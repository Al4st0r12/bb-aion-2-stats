import { randomUUID } from "node:crypto";
import { mkdir, rename, unlink, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const retryableRenameCodes = new Set(["EPERM", "EACCES", "EBUSY"]);
const renameRetryDelaysMs = [40, 80, 160, 320, 500, 500];

function delay(milliseconds) {
  return new Promise(function(resolve) { setTimeout(resolve, milliseconds); });
}

export async function writeFileAtomically(target, contents, options = {}) {
  const fileOps = options.fileOps || { mkdir, rename, unlink, writeFile };
  const wait = options.delay || delay;
  const makeId = options.makeId || randomUUID;
  await fileOps.mkdir(dirname(target), { recursive: true });

  // A fixed .tmp name can collide with another process or a leftover from a
  // previous interrupted write. Keep every replacement isolated on Windows.
  const temp = `${target}.${process.pid}.${makeId()}.tmp`;
  let mayExist = true;
  try {
    // flush: after a power cut the new name must never point at an empty file.
    await fileOps.writeFile(temp, contents, { encoding: "utf8", flag: "wx", flush: true });
    for (let attempt = 0; ; attempt += 1) {
      try {
        await fileOps.rename(temp, target);
        mayExist = false;
        return;
      } catch (error) {
        if (!retryableRenameCodes.has(error?.code) || attempt >= renameRetryDelaysMs.length) throw error;
        await wait(renameRetryDelaysMs[attempt]);
      }
    }
  } catch (error) {
    if (mayExist) await fileOps.unlink(temp).catch(function() {});
    throw error;
  }
}
