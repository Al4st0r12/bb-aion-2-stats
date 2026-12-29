//! Pets for the BB-AION pet tracker: your collection, each soul as you get
//! it, and the monsters the game shows around you.
//!
//! Nothing extra is captured: these are frames the meter reads anyway. The
//! layouts come from Shugo's Ledger (taengu/A2Tools-Plugins, `pet-souls`,
//! GPL-3.0), whose decoders are ported here:
//!
//! - `00 90` at login, on map loads and with the Genus window: a `u32`, then
//!   `<n varint>` × (pet `u32`, `u32`, level `u32`), then `<n varint>` ×
//!   (pet `u32`, souls `u32`). The rest is your Genus (`capture::genus`).
//! - `0D 90` souls gained: `<n u8>` × (pet `u32`, amount `u32`).
//! - `14 90` a pet reached a level, `09 90` a pet unlocked: 2 bytes, pet
//!   `u32`, level `u32`.
//! - `41 36` an NPC in range, `42 36` one gone, `21 36` a map load, `23 36`
//!   a teleport, `2A 38` / `2B 38` your own effects, which say where you are.
//!   These two come in more lengths than the decoders above know; all end in
//!   the position. One read only that way is marked `rough`.
//!   A spawn can also sit inside another record (`embedded_spawn`).
//!
//! What your own client sends is encrypted and is left alone.
//!
//! Only your own position is read, never another player's: a position record
//! counts only when its source is the local player.

use std::collections::{HashMap, VecDeque};
use std::sync::atomic::{AtomicBool, Ordering};

use parking_lot::Mutex;
use serde::Serialize;

use crate::capture::stream_processor::read_varint;

/// Which character an event belongs to is settled a moment later: at login
/// the pet list comes a few records before the one naming the character.
const SETTLE_MS: i64 = 600;
/// An event whose character stays unknown this long goes out without one.
const NAME_WAIT_MS: i64 = 30_000;
/// A whole list doesn't wait that long: the game sends it only at login and
/// on a map load, and with the meter started later your name may come first
/// with a kill's loot. It goes out without a name, and `Owner` follows.
const LIST_WAIT_MS: i64 = 2_000;
const MAX_EVENTS: usize = 600;
/// Whole lists are large and each replaces the last.
const MAX_LISTS: usize = 4;
const MAX_PETS: usize = 2_000;
const MAX_NPCS: usize = 600;
/// A map load or teleport leaves the monsters behind, except those whose
/// spawn was read just before it.
const MOVE_KEEP_MS: i64 = 3_000;
/// Centimetres: farther than this, its leaving was missed.
const FORGET_CM: f32 = 20_000.0;
const ROUGH_AFTER_MS: i64 = 1_000;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum PetEvent {
    /// The whole collection: (pet, level) and (pet, souls toward the next).
    List { levels: Vec<(u32, u32)>, points: Vec<(u32, u32)> },
    Souls { souls: Vec<(u32, u32)> },
    Level { pet: u32, level: u32 },
    Unlocked { pet: u32, level: u32 },
    /// Whose the last list that went out without a name is.
    Owner,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Who {
    pub name: String,
    pub server: u16,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Numbered {
    pub seq: u64,
    pub at: i64,
    pub who: Option<Who>,
    #[serde(flatten)]
    pub event: PetEvent,
}

type Pos = [f32; 3];

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub struct Npc {
    pub entity: u64,
    pub npc: u32,
    pub pos: Pos,
    pub at: i64,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub struct Me {
    pub pos: Pos,
    pub at: i64,
    pub rough: bool,
}

/// How often each kind of record was read, or was there and could not be:
/// says why the radar stands still.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Counts {
    pub spawns: u32,
    pub embedded: u32,
    pub unread_spawns: u32,
    /// Players' spirits and ground spells: read, and left out.
    pub summons: u32,
    pub gone: u32,
    pub own: u32,
    pub own_rough: u32,
}

/// What the overlay needs about the surroundings.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Surroundings {
    pub map: Option<u32>,
    pub me: Option<Me>,
    pub npcs: Vec<Npc>,
    pub counts: Counts,
    pub unread: Vec<String>,
}

enum Frame {
    Pet(PetEvent),
    Spawn(u64, u32, Pos),
    Gone(u64),
    Map(u32, Option<Pos>),
    Teleport(Pos),
    /// The last: read only by its place at the end.
    Own(u64, Pos, bool),
}

struct Reader<'a>(&'a [u8]);

impl Reader<'_> {
    fn take<const N: usize>(&mut self) -> Option<[u8; N]> {
        let (head, rest) = self.0.split_at_checked(N)?;
        self.0 = rest;
        head.try_into().ok()
    }
    fn skip(&mut self, n: usize) -> Option<()> {
        self.0 = self.0.get(n..)?;
        Some(())
    }
    fn u8(&mut self) -> Option<u8> {
        self.take::<1>().map(|[b]| b)
    }
    fn u32(&mut self) -> Option<u32> {
        self.take().map(u32::from_le_bytes)
    }
    fn varint(&mut self) -> Option<u64> {
        let v = read_varint(self.0, 0);
        self.skip(usize::try_from(v.length).ok().filter(|&n| n > 0)?)?;
        u64::try_from(v.value).ok()
    }
    /// A position in the game's world units (centimetres), None when the
    /// numbers can't be one.
    fn pos(&mut self) -> Option<Pos> {
        let pos = [self.f32()?, self.f32()?, self.f32()?];
        plausible(pos).then_some(pos)
    }
    fn f32(&mut self) -> Option<f32> {
        self.take().map(f32::from_le_bytes)
    }
}

fn plausible(pos: Pos) -> bool {
    pos.iter().all(|v| v.is_finite() && v.abs() < 2e6) && pos.iter().any(|v| *v != 0.0)
}

/// Pet ids are four digits (1001 to 1299 so far); a misread frame is not
/// taken for a pet.
fn pet_id(pet: u32) -> bool {
    (1_000..10_000).contains(&pet)
}

/// NPCs a player's skill spawns (spirits, ground spells): never a soul.
fn player_summon(npc: u32) -> bool {
    (2_920_000..2_930_000).contains(&npc)
}

fn parse(packet: &[u8], around: bool) -> Option<Frame> {
    let len = usize::try_from(read_varint(packet, 0).length).ok().filter(|&n| n > 0)?;
    let op: [u8; 2] = packet.get(len..len + 2)?.try_into().ok()?;
    let mut r = Reader(&packet[len + 2..]);
    match op {
        [0x00, 0x90] => pet_list(&mut r).map(Frame::Pet),
        [0x0D, 0x90] => {
            let n = r.u8()?;
            let souls = (0..n)
                .map(|_| Some((r.u32().filter(|&p| pet_id(p))?, r.u32().filter(|a| (1..=1_000).contains(a))?)))
                .collect::<Option<Vec<_>>>()?;
            (!souls.is_empty()).then_some(Frame::Pet(PetEvent::Souls { souls }))
        }
        [0x14 | 0x09, 0x90] => {
            r.skip(2)?;
            let pet = r.u32().filter(|&p| pet_id(p))?;
            let level = r.u32().filter(|l| *l <= 20)?;
            Some(Frame::Pet(if op[0] == 0x14 { PetEvent::Level { pet, level } } else { PetEvent::Unlocked { pet, level } }))
        }
        _ if !around && op != [0x21, 0x36] => None,
        [0x41, 0x36] => spawn(&mut r),
        [0x42, 0x36] => r.varint().map(Frame::Gone),
        [0x21, 0x36] => {
            r.skip(4)?;
            let map = r.u32()?;
            r.skip(8)?;
            Some(Frame::Map(map, r.pos()))
        }
        // Flag 0: you being teleported, not another entity's update.
        [0x23, 0x36] => {
            if r.u8()? != 0 {
                return None;
            }
            r.skip(5)?;
            r.pos().map(Frame::Teleport)
        }
        [0x2A | 0x2B, 0x38] => own_effect(op[0], Reader(r.0)).or_else(|| {
            let source = r.varint()?;
            // On anyone but you it says where they are: not read.
            r.skip(if op[0] == 0x2A { 2 } else { 1 })?;
            r.varint()?;
            r.skip(20)?;
            if r.varint()? != source {
                return None;
            }
            let end = r.0.len().checked_sub(12)?;
            r.skip(end)?;
            r.pos().map(|pos| Frame::Own(source, pos, true))
        }),
        _ => None,
    }
}

/// `41 36`: the entity, its masks and sometimes a name, all of a length that
/// changes from spawn to spawn and with patches, then the NPC id, `40 02` or
/// `00 02`, and the position. So the id is looked for, as the meter itself
/// does (`spawn_mob_code`), and must be followed by a position.
fn spawn(r: &mut Reader) -> Option<Frame> {
    let entity = r.varint()?;
    let (npc, pos) = (0..=60).find_map(|at| {
        let mut r = Reader(r.0.get(at..)?);
        let npc = r.u32().filter(|n| (2_000_000..3_000_000).contains(n))?;
        let mark = r.take::<2>()?;
        // Three bytes in is where Shugo's Ledger reads it, whatever the mark.
        (at == 3 || matches!(mark[0], 0x00 | 0x40) && mark[1] == 0x02).then_some(())?;
        Some((npc, r.pos()?))
    })?;
    Some(Frame::Spawn(entity, npc, pos))
}

/// The start of a spawn that could not be read, for finding out why. Letters
/// are blanked: a spawn can carry a player's name.
fn sample(packet: &[u8]) -> String {
    use std::fmt::Write;
    packet.iter().take(80).fold(String::new(), |mut out, b| {
        let _ = if b.is_ascii_alphabetic() || *b >= 0xC0 { write!(out, "..") } else { write!(out, "{b:02x}") };
        out
    })
}

/// The two layouts of an effect of yours on yourself that are known for sure.
fn own_effect(kind: u8, mut r: Reader) -> Option<Frame> {
    match kind {
        0x2A => {
            let source = r.varint()?;
            let (one, kind) = (r.u8()?, r.u8()?);
            r.varint()?;
            r.skip(20)?;
            if r.varint()? != source || one != 1 || r.u8()? != 1 {
                return None;
            }
            // Kind 13 has 4 more bytes before the last flag.
            if kind == 0x13 {
                r.skip(4)?;
            } else if kind != 0x11 {
                return None;
            }
            (r.u8()? == 0).then_some(())?;
            r.pos().map(|pos| Frame::Own(source, pos, false))
        }
        // A mantra of yours ticking on you.
        _ => {
            let source = r.varint()?;
            let kind = r.u8()?;
            r.varint()?;
            r.skip(20)?;
            if r.varint()? != source || kind != 0x13 {
                return None;
            }
            r.skip(5)?;
            (r.u8()? == 2).then_some(())?;
            r.pos().map(|pos| Frame::Own(source, pos, false))
        }
    }
}

fn pet_list(r: &mut Reader) -> Option<PetEvent> {
    r.u32()?;
    let count = |r: &mut Reader| usize::try_from(r.varint()?).ok().filter(|&n| n <= MAX_PETS);
    let n = count(r)?;
    let levels = (0..n)
        .map(|_| {
            let pet = r.u32()?;
            r.u32()?;
            Some((pet, r.u32().filter(|l| *l <= 20)?))
        })
        .collect::<Option<Vec<_>>>()?;
    let n = count(r)?;
    let points = (0..n).map(|_| Some((r.u32()?, r.u32()?))).collect::<Option<Vec<_>>>()?;
    let ids = || levels.iter().chain(&points).map(|(pet, _)| *pet);
    ids().all(pet_id).then_some(PetEvent::List { levels, points })
}

#[derive(Debug, Default)]
struct Inner {
    /// Moves on each change of the events and of the surroundings.
    events_rev: u64,
    around_rev: u64,
    seq: u64,
    waiting: VecDeque<(i64, PetEvent)>,
    /// The last list went out without a name.
    unowned: bool,
    events: VecDeque<Numbered>,
    map: Option<u32>,
    me: Option<Me>,
    npcs: HashMap<u64, Npc>,
    counts: Counts,
    unread: VecDeque<String>,
}

/// The pet tracker's state. Without the tracker only your own pet records
/// and the map's number are kept; the surroundings cost nothing.
#[derive(Debug, Default)]
pub struct Feed {
    around: AtomicBool,
    inner: Mutex<Inner>,
}

impl Feed {
    pub fn set_around(&self, on: bool) {
        if self.around.swap(on, Ordering::Relaxed) != on && !on {
            let mut inner = self.inner.lock();
            inner.npcs = HashMap::new();
            inner.me = None;
            inner.around_rev += 1;
        }
    }

    pub fn frame(&self, packet: &[u8], now: i64, local_player: impl Fn() -> Option<i64>) {
        let around = self.around.load(Ordering::Relaxed);
        let Some(frame) = parse(packet, around) else {
            let head = usize::try_from(read_varint(packet, 0).length).unwrap_or(0);
            if around && packet.get(head..head + 2) == Some(&[0x41, 0x36]) {
                let mut inner = self.inner.lock();
                inner.counts.unread_spawns += 1;
                if inner.unread.len() >= 8 {
                    inner.unread.pop_front();
                }
                inner.unread.push_back(sample(&packet[head..]));
            }
            return;
        };
        // Read before locking: it takes the storage's own lock.
        if let Frame::Own(source, ..) = &frame
            && i64::try_from(*source).ok() != local_player()
        {
            return;
        }
        let mut inner = self.inner.lock();
        match frame {
            Frame::Pet(event) => {
                if inner.waiting.len() >= MAX_EVENTS {
                    inner.waiting.pop_front();
                }
                inner.waiting.push_back((now, event));
                return;
            }
            Frame::Spawn(_, npc, _) if player_summon(npc) => {
                inner.counts.summons += 1;
                return;
            }
            Frame::Spawn(entity, npc, pos) => {
                if inner.npcs.len() >= MAX_NPCS && !inner.npcs.contains_key(&entity)
                    && let Some(oldest) = inner.npcs.values().min_by_key(|n| n.at).map(|n| n.entity)
                {
                    inner.npcs.remove(&oldest);
                }
                inner.npcs.insert(entity, Npc { entity, npc, pos, at: now });
                inner.counts.spawns += 1;
            }
            Frame::Gone(entity) => {
                if inner.npcs.remove(&entity).is_none() {
                    return;
                }
                inner.counts.gone += 1;
            }
            Frame::Map(map, pos) => {
                inner.left(now);
                if map > 0 {
                    inner.map = Some(map);
                }
                inner.me = pos.map(|pos| Me { pos, at: now, rough: false });
            }
            Frame::Teleport(pos) => {
                inner.left(now);
                inner.me = Some(Me { pos, at: now, rough: false });
            }
            Frame::Own(_, pos, rough) => {
                if rough {
                    inner.counts.own_rough += 1;
                    // Never against a sure one just read, nor far off it.
                    if inner.me.is_some_and(|me| {
                        let age = now - me.at;
                        let far = (me.pos[0] - pos[0]).hypot(me.pos[1] - pos[1]);
                        (!me.rough && age < ROUGH_AFTER_MS) || (age < 5_000 && far > FORGET_CM / 2.0)
                    }) {
                        return;
                    }
                } else {
                    inner.counts.own += 1;
                }
                inner.me = Some(Me { pos, at: now, rough });
                inner.npcs.retain(|_, n| (n.pos[0] - pos[0]).hypot(n.pos[1] - pos[1]) <= FORGET_CM);
            }
        }
        inner.around_rev += 1;
    }

    /// A spawn found inside another record; `data` starts at its `41 36`.
    /// Its own frame, when there is one, has been read before.
    pub fn embedded_spawn(&self, data: &[u8], now: i64) {
        if !self.around.load(Ordering::Relaxed) || !data.starts_with(&[0x41, 0x36]) {
            return;
        }
        let Some(Frame::Spawn(entity, npc, pos)) = spawn(&mut Reader(&data[2..])) else { return };
        if player_summon(npc) {
            return;
        }
        let mut inner = self.inner.lock();
        // Found by looking, not by its frame: it must be around you.
        let near = |to: &Pos| (to[0] - pos[0]).hypot(to[1] - pos[1]) <= FORGET_CM;
        if inner.npcs.contains_key(&entity)
            || inner.npcs.len() >= MAX_NPCS
            || !inner.me.map_or_else(|| inner.npcs.values().any(|n| near(&n.pos)), |me| near(&me.pos))
        {
            return;
        }
        inner.npcs.insert(entity, Npc { entity, npc, pos, at: now });
        inner.counts.embedded += 1;
        inner.around_rev += 1;
    }

    /// File the events that have settled under the character playing.
    /// `who`: that character, None while a login is under way or unknown.
    pub fn settle(&self, now: i64, who: Option<Who>) {
        let mut inner = self.inner.lock();
        // Not while a newer list waits: that may be another character's.
        if inner.unowned && who.is_some() && !inner.waiting.iter().any(|(_, e)| matches!(e, PetEvent::List { .. })) {
            inner.waiting.push_front((now - SETTLE_MS, PetEvent::Owner));
        }
        while let Some((at, event)) = inner.waiting.front() {
            let age = now - at;
            let list = matches!(event, PetEvent::List { .. });
            // After a list without a name, what follows belongs to it.
            let wait = if list || inner.unowned { LIST_WAIT_MS } else { NAME_WAIT_MS };
            if age < SETTLE_MS || (who.is_none() && age < wait) {
                break;
            }
            let Some((at, event)) = inner.waiting.pop_front() else { break };
            if list {
                inner.unowned = who.is_none();
            } else if event == PetEvent::Owner {
                inner.unowned = false;
            }
            inner.seq += 1;
            inner.events_rev += 1;
            let numbered = Numbered { seq: inner.seq, at, who: who.clone(), event };
            inner.events.push_back(numbered);
            let is_list = |n: &Numbered| matches!(n.event, PetEvent::List { .. });
            if inner.events.iter().filter(|n| is_list(n)).count() > MAX_LISTS
                && let Some(i) = inner.events.iter().position(is_list)
            {
                inner.events.remove(i);
            }
            if inner.events.len() > MAX_EVENTS {
                inner.events.pop_front();
            }
        }
    }

    /// The events, when they changed since `rev`.
    pub fn events_since(&self, rev: u64) -> Option<(u64, Vec<Numbered>)> {
        let inner = self.inner.lock();
        (inner.events_rev != rev).then(|| (inner.events_rev, inner.events.iter().cloned().collect()))
    }

    pub fn around_rev(&self) -> u64 {
        self.inner.lock().around_rev
    }

    pub fn surroundings(&self) -> Surroundings {
        let inner = self.inner.lock();
        let mut npcs: Vec<Npc> = inner.npcs.values().copied().collect();
        npcs.sort_unstable_by_key(|n| n.entity);
        Surroundings { map: inner.map, me: inner.me, npcs, counts: inner.counts, unread: inner.unread.iter().cloned().collect() }
    }
}

impl Inner {
    fn left(&mut self, now: i64) {
        self.npcs.retain(|_, n| n.at >= now - MOVE_KEEP_MS);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn packet(op: [u8; 2], body: &[&[u8]]) -> Vec<u8> {
        let body: Vec<u8> = body.concat();
        let mut p = vec![u8::try_from(body.len() + 3).unwrap_or(0x7F) & 0x7F];
        p.extend(op);
        p.extend(body);
        p
    }
    fn le(v: u32) -> [u8; 4] {
        v.to_le_bytes()
    }
    fn at(x: f32, y: f32) -> Vec<u8> {
        [x, y, 100.0].iter().flat_map(|v| v.to_le_bytes()).collect()
    }
    fn spawn(entity: u8, npc: u32, x: f32, y: f32) -> Vec<u8> {
        packet([0x41, 0x36], &[&[entity, 0x0C, 0x20, 0, 0, 0], &le(npc), &[0x40, 0x02], &at(x, y)])
    }
    fn own(source: u8, target: u8, kind: u8, x: f32, y: f32) -> Vec<u8> {
        let more: &[u8] = if kind == 0x13 { &[9, 9, 9, 9] } else { &[] };
        packet([0x2A, 0x38], &[&[source, 1, kind, 5], &[0; 20], &[target, 1], more, &[0], &at(x, y)])
    }
    fn who(name: &str, server: u16) -> Option<Who> {
        Some(Who { name: name.into(), server })
    }
    fn souls(pairs: &[(u32, u32)]) -> Vec<u8> {
        let body: Vec<u8> = pairs.iter().flat_map(|(p, a)| [le(*p), le(*a)].concat()).collect();
        packet([0x0D, 0x90], &[&[pairs.len() as u8], &body])
    }

    /// The recorded game packet that also carries the Genus.
    #[test]
    fn the_games_own_pet_list_is_read() {
        let Some(Frame::Pet(PetEvent::List { levels, points })) = parse(include_bytes!("genus_sample.bin"), false) else {
            panic!("the sample has a pet list");
        };
        assert!(!levels.is_empty());
        assert!(levels.iter().all(|(p, l)| pet_id(*p) && *l <= 3), "{levels:?}");
        assert!(points.iter().all(|(p, s)| pet_id(*p) && *s < 75), "{points:?}");
    }

    #[test]
    fn a_kill_can_give_souls_for_two_pets_and_a_misread_one_gives_none() {
        let f = Feed::default();
        f.frame(&souls(&[(1005, 1), (1007, 2)]), 0, || None);
        f.frame(&souls(&[(77, 1)]), 0, || None);
        f.frame(&souls(&[(1005, 0)]), 0, || None);
        f.settle(1_000, who("A", 1301));
        let (_, events) = f.events_since(0).unwrap();
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].event, PetEvent::Souls { souls: vec![(1005, 1), (1007, 2)] });
    }

    #[test]
    fn events_wait_for_the_character_and_keep_their_order() {
        let f = Feed::default();
        f.frame(&souls(&[(1005, 1)]), 0, || None);
        f.settle(100, who("Old", 1301));
        assert!(f.events_since(0).is_none(), "not filed under who played before");
        f.settle(700, None);
        assert!(f.events_since(0).is_none(), "a login is under way");
        f.settle(900, who("New", 2301));
        let (rev, events) = f.events_since(0).unwrap();
        assert_eq!((events[0].seq, events[0].who.clone()), (1, who("New", 2301)));
        assert!(f.events_since(rev).is_none());
        f.frame(&souls(&[(1005, 1)]), 1_000, || None);
        f.settle(1_000 + NAME_WAIT_MS, None);
        assert_eq!(f.events_since(rev).unwrap().1[1].who, None);
    }

    #[test]
    fn a_list_does_not_wait_for_a_kill_to_name_you() {
        let f = Feed::default();
        let list = include_bytes!("genus_sample.bin");
        f.frame(list, 0, || None);
        f.settle(1_000, None);
        assert!(f.events_since(0).is_none(), "a login names you within moments");
        f.settle(LIST_WAIT_MS, None);
        f.frame(&souls(&[(1005, 1)]), 5_000, || None);
        f.settle(7_000, None);
        let (rev, events) = f.events_since(0).unwrap();
        assert!(matches!(events[0].event, PetEvent::List { .. }) && events[0].who.is_none());
        assert!(matches!(events[1].event, PetEvent::Souls { .. }) && events[1].who.is_none());
        f.settle(9_000, who("A", 1301));
        f.settle(9_250, who("A", 1301));
        let (rev, events) = f.events_since(rev).unwrap();
        assert_eq!(events.len(), 3, "said once");
        assert_eq!((&events[2].event, events[2].who.clone()), (&PetEvent::Owner, who("A", 1301)));
        // The next login's list is never given to who played before.
        f.frame(list, 20_000, || None);
        f.settle(22_000, None);
        f.frame(list, 23_000, || None);
        f.settle(23_100, who("B", 1301));
        assert_eq!(f.events_since(rev).unwrap().1.len(), 4, "a newer list waits");
        f.settle(23_600, who("B", 1301));
        let last = f.events_since(rev).unwrap().1.pop().unwrap();
        assert!(matches!(last.event, PetEvent::List { .. }) && last.who == who("B", 1301));
    }

    #[test]
    fn surroundings_follow_the_game_only_while_wanted() {
        let f = Feed::default();
        let me = || Some(7);
        f.frame(&spawn(1, 2_100_075, 100.0, 0.0), 0, me);
        assert!(f.surroundings().npcs.is_empty(), "off: nothing is kept");
        f.set_around(true);
        f.frame(&spawn(1, 2_100_075, 1_000.0, 0.0), 10, me);
        f.frame(&spawn(2, 2_920_011, 1_000.0, 0.0), 10, me);
        f.frame(&spawn(3, 2_100_480, 90_000.0, 0.0), 10, me);
        assert_eq!(f.surroundings().npcs.len(), 2, "a player's summon is no monster");
        f.frame(&own(8, 8, 0x11, 5.0, 5.0), 20, me);
        f.frame(&own(7, 9, 0x11, 5.0, 5.0), 20, me);
        assert_eq!(f.surroundings().me, None, "never another player's position");
        f.frame(&own(7, 7, 0x13, 40.0, 50.0), 30, me);
        let s = f.surroundings();
        assert_eq!(s.me, Some(Me { pos: [40.0, 50.0, 100.0], at: 30, rough: false }));
        assert_eq!(s.npcs.iter().map(|n| n.entity).collect::<Vec<_>>(), [1], "out of range long ago");
        f.frame(&packet([0x42, 0x36], &[&[1, 0, 1]]), 40, me);
        assert!(f.surroundings().npcs.is_empty());
    }

    #[test]
    fn longer_records_about_you_and_spawns_inside_others_count_too() {
        let f = Feed::default();
        f.set_around(true);
        let me = || Some(7);
        // A layout not known: only its end says where you are.
        let other = |source: u8, x: f32| own(source, source, 0x15, x, 0.0);
        f.frame(&other(8, 500.0), 0, me);
        assert_eq!(f.surroundings().me, None, "another player's is never read");
        f.frame(&other(7, 500.0), 1_000, me);
        assert_eq!(f.surroundings().me.map(|m| (m.pos[0], m.rough)), Some((500.0, true)));
        f.frame(&own(7, 7, 0x11, 700.0, 0.0), 1_100, me);
        f.frame(&other(7, 900.0), 1_500, me);
        assert_eq!(f.surroundings().me.map(|m| (m.pos[0], m.rough)), Some((700.0, false)), "a sure one stands");
        f.frame(&other(7, 900.0), 2_200, me);
        assert_eq!(f.surroundings().me.map(|m| m.pos[0]), Some(900.0));
        f.frame(&other(7, 90_000.0), 2_300, me);
        assert_eq!(f.surroundings().me.map(|m| m.pos[0]), Some(900.0), "no jumps");
        // Longer masks, and a name before the id: still found.
        f.frame(&packet([0x41, 0x36], &[&[5, 0x5C, 0x20, 1, 0, 1, 4, b'A', b'b', b'c', b'd'], &le(2_100_480), &[0, 2], &at(950.0, 0.0)]), 2_350, me);
        f.frame(&packet([0x41, 0x36], &[&[6, 0x5C, 0x20, 1, 0, 1, 4, b'A', b'b', 9, 9]]), 2_360, me);
        let around = f.surroundings();
        assert_eq!(around.npcs.iter().map(|n| n.npc).collect::<Vec<_>>(), [2_100_480]);
        assert_eq!((around.counts.unread_spawns, &around.unread[0][4..]), (1, "065c2001000104....0909"));
        let inside = &spawn(9, 2_100_075, 1_000.0, 0.0)[1..];
        f.embedded_spawn(inside, 2_400);
        f.embedded_spawn(inside, 2_500);
        f.embedded_spawn(&spawn(10, 2_100_075, 900_000.0, 0.0)[1..], 2_500);
        let around = f.surroundings();
        assert_eq!((around.npcs.len(), around.counts.embedded, around.counts.own, around.counts.own_rough), (2, 1, 1, 4));
    }

    #[test]
    fn a_new_map_clears_the_old_monsters() {
        let f = Feed::default();
        f.set_around(true);
        f.frame(&spawn(1, 2_100_075, 1.0, 1.0), 0, || None);
        f.frame(&spawn(2, 2_100_480, 1.0, 1.0), 9_000, || None);
        f.frame(&packet([0x21, 0x36], &[&le(1), &le(1110), &[0; 8], &at(3.0, 4.0)]), 10_000, || None);
        let s = f.surroundings();
        assert_eq!((s.map, s.npcs.len()), (Some(1110), 1));
        f.set_around(false);
        assert_eq!((f.surroundings().map, f.surroundings().npcs.len()), (Some(1110), 0));
    }

    #[test]
    fn cut_frames_never_panic() {
        for whole in [spawn(1, 2_100_075, 1.0, 1.0), own(7, 7, 0x13, 1.0, 1.0), souls(&[(1005, 1)]), include_bytes!("genus_sample.bin").to_vec()] {
            for n in 0..whole.len() {
                parse(&whole[..n], true);
            }
        }
    }
}
