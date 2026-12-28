(() => {
  "use strict";

  const seconds = document.getElementById("bbResetSeconds");
  if (seconds) {
    const sync = () => seconds.value = localStorage.getItem("bbResetSeconds") || "90";
    sync();
    seconds.onchange = () => {
      if (seconds.value && seconds.validity.valid) localStorage.setItem("bbResetSeconds", seconds.value);
      sync();
    };
  }
  const PREFIX = "bbAion.dps.design.v1";
  const THEME_KEY = `${PREFIX}.theme`;
  const TARGET_KEY = `${PREFIX}.target`;
  const THEMES = new Set(["abyss", "shugo", "dimension", "frost", "emerald", "crimson", "nebula", "terminal", "chronicle", "forge", "sakura", "clear", "voltfox", "lantern", "reef"]);
  const DEFAULTS = Object.freeze({ dataUrl: "", filename: "", sourceBytes: 0, fit: "contain", fitVersion: 3, layoutVersion: 5, zoom: 1, rotation: 0, x: 0, y: 0, opacity: 74 });
  const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));
  const t = (key, fallback) => window.i18n?.t?.(`bbDesign.${key}`, fallback) || fallback;
  const byId = (id) => document.getElementById(id);
  const chooseButton = document.querySelector(".bbDesignChoose");
  const previewMeter = document.querySelector(".bbDesignPreviewMeter");
  const thumbnail = document.querySelector(".bbDesignThumbnailImage");
  const fileName = document.querySelector(".bbDesignFileName");
  const fileSize = document.querySelector(".bbDesignFileSize");
  const status = document.querySelector(".bbDesignStatus");
  const targetSelect = byId("bbDesignTarget");
  const zoomInput = document.querySelector(".bbDesignZoom");
  const rotationInput = document.querySelector(".bbDesignRotation");
  const opacityInput = document.querySelector(".bbDesignOpacity");
  const fitButtons = [...document.querySelectorAll("[data-bb-fit]")];
  const tabs = [...document.querySelectorAll("[data-bb-design-tab]")];
  const panes = [...document.querySelectorAll("[data-bb-design-pane]")];
  let editingRecord = { ...DEFAULTS };
  let editingStorageKey = "";
  let saveTimer = 0;
  let drag = null;
  let handedOver = "";

  const safeGet = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const safeSet = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
  const currentCharacter = () => {
    const input = byId("characterNameInput");
    if (input && document.activeElement === input) return String(input.value || "").trim();
    return String(window.dpsApp?.USER_NAME || window._dpsApp?.USER_NAME || input?.value || "").trim();
  };
  const currentServer = () => String(window.dpsApp?.USER_SERVER || window._dpsApp?.USER_SERVER || "").trim();
  const characterKey = (name = currentCharacter(), server = currentServer()) => `${PREFIX}.background.character.${encodeURIComponent(`${name.toLocaleLowerCase()}@${server}`)}`;
  const activeKey = () => targetSelect?.value === "character" && currentCharacter()
    ? characterKey()
    : `${PREFIX}.background.default`;
  const readRecord = (key) => {
    try {
      const value = JSON.parse(safeGet(key) || "null");
      if (!value || typeof value !== "object" || typeof value.dataUrl !== "string" || !/^data:image\/(?:webp|png|jpeg);base64,/i.test(value.dataUrl)) return { ...DEFAULTS };
      const hasCurrentLayout = Number(value.layoutVersion) >= 5;
      return {
        ...DEFAULTS,
        ...value,
        // Earlier versions cropped inside the small identity card or filled
        // the wider tracker with a cropped image. Show the full image by default.
        fit: hasCurrentLayout && value.fit === "cover" ? "cover" : "contain",
        fitVersion: 3,
        layoutVersion: 5,
        zoom: hasCurrentLayout ? clamp(value.zoom, value.fit === "cover" ? 1 : 0.8, 2.4) : 1,
        rotation: hasCurrentLayout ? clamp(value.rotation, -180, 180) : 0,
        x: hasCurrentLayout ? clamp(value.x, -50, 50) : 0,
        y: hasCurrentLayout ? clamp(value.y, -50, 50) : 0,
        opacity: clamp(value.opacity, 15, 100),
      };
    } catch { return { ...DEFAULTS }; }
  };
  const currentTargetRecord = () => readRecord(activeKey());
  const runtimeRecord = () => {
    const name = currentCharacter();
    if (name) {
      const character = readRecord(characterKey(name));
      if (character.dataUrl) return character;
    }
    return readRecord(`${PREFIX}.background.default`);
  };
  const readTheme = () => {
    const saved = safeGet(THEME_KEY) || "abyss";
    return THEMES.has(saved) ? saved : "abyss";
  };
  const applyTransform = (image, record) => {
    if (!image) return;
    image.style.objectFit = record.fit;
    image.style.opacity = String(record.opacity / 100);
    const rect = image.closest(".bbMeterImageClip")?.getBoundingClientRect?.();
    const width = Math.max(1, Number(rect?.width) || 380);
    const height = Math.max(1, Number(rect?.height) || 220);
    const radians = Math.abs(Number(record.rotation) || 0) * Math.PI / 180;
    const cos = Math.abs(Math.cos(radians));
    const sin = Math.abs(Math.sin(radians));
    const rotationCover = record.fit === "cover" ? Math.max(cos + (height / width) * sin, cos + (width / height) * sin) : 1;
    image.style.transform = `translate3d(${record.x}%, ${record.y}%, 0) scale(${record.zoom * rotationCover}) rotate(${record.rotation}deg)`;
  };
  const applyTheme = () => {
    const theme = readTheme();
    document.documentElement.dataset.bbTheme = theme;
    // The desktop app's pet radar wears the same design.
    if (window.A2_VIEW === "main" && theme !== handedOver) {
      handedOver = theme;
      window.__TAURI__?.core?.invoke?.("bb_design", { theme }).catch(() => { handedOver = ""; });
    }
    document.querySelectorAll("[data-bb-theme-choice]").forEach((button) => {
      const selected = button.dataset.bbThemeChoice === theme;
      button.classList.toggle("isActive", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  };
  const applyImageToMeter = (meter, record) => {
    if (!meter) return;
    let clip = meter.querySelector(":scope > .bbMeterImageClip");
    if (!clip) {
      clip = document.createElement("div");
      clip.className = "bbMeterImageClip";
      clip.setAttribute("aria-hidden", "true");
      const image = document.createElement("img");
      image.className = "bb-meter-user-art";
      image.alt = "";
      image.draggable = false;
      const fill = document.createElement("img");
      fill.className = "bb-meter-user-fill";
      fill.alt = "";
      fill.setAttribute("aria-hidden", "true");
      fill.draggable = false;
      fill.hidden = true;
      const shade = document.createElement("span");
      shade.className = "bb-meter-user-shade";
      clip.append(fill, image, shade);
      meter.prepend(clip);
    }
    const image = clip.querySelector(".bb-meter-user-art");
    const fill = clip.querySelector(".bb-meter-user-fill");
    if (!image) return;
    if (!record.dataUrl) {
      image.hidden = true;
      image.removeAttribute("src");
      if (fill) { fill.hidden = true; fill.removeAttribute("src"); }
      meter.classList.remove("has-user-image");
      meter.querySelector(".bb-character-card")?.classList.remove("has-user-image");
      meter.classList.remove("hasImage");
      return;
    }
    if (image.src !== record.dataUrl) image.src = record.dataUrl;
    if (fill) {
      if (fill.src !== record.dataUrl) fill.src = record.dataUrl;
      fill.hidden = false;
      fill.style.opacity = String(record.opacity / 100);
    }
    image.hidden = false;
    applyTransform(image, record);
    meter.classList.add("has-user-image");
    meter.classList.add("hasImage");
    meter.querySelector(".bb-character-card")?.classList.add("has-user-image");
  };
  const applyRuntimeImage = () => {
    const meter = [...document.querySelectorAll(".meter")].find((item) => !item.classList.contains("bbDesignPreviewMeter"));
    if (meter) applyImageToMeter(meter, runtimeRecord());
  };
  const setStatus = (key, fallback, isError = false) => {
    if (!status) return;
    status.textContent = key ? t(key, fallback) : "";
    status.classList.toggle("isError", !!isError);
  };
  const targetHasCharacter = () => !!currentCharacter();
  const syncScope = () => {
    const option = targetSelect?.querySelector('option[value="character"]');
    if (option) option.disabled = !targetHasCharacter();
    if (targetSelect?.value === "character" && !targetHasCharacter()) {
      targetSelect.value = "default";
      safeSet(TARGET_KEY, "default");
    }
  };
  const showFileDetails = (record) => {
    if (fileName) fileName.textContent = record.dataUrl ? (record.filename || t("selectedImage", "Selected background image")) : t("noImage", "No image selected");
    if (fileSize) {
      const bytes = Number(record.sourceBytes) || 0;
      fileSize.textContent = record.dataUrl
        ? `${(bytes / (1024 * 1024)).toFixed(1)} MB · ${t("localOnly", "Saved only on this PC")}`
        : t("imageHelp", "Saved only on this PC. Your image is never uploaded.");
    }
    if (thumbnail) {
      thumbnail.hidden = !record.dataUrl;
      if (record.dataUrl && thumbnail.src !== record.dataUrl) thumbnail.src = record.dataUrl;
      if (record.dataUrl) {
        thumbnail.style.objectFit = "contain";
        thumbnail.style.opacity = "1";
        thumbnail.style.transform = "none";
      }
      if (!record.dataUrl) thumbnail.removeAttribute("src");
    }
    const removeButton = document.querySelector(".bbDesignRemove");
    if (removeButton) removeButton.disabled = !record.dataUrl;
    const chooseLabel = document.querySelector(".bbDesignChoose span");
    if (chooseLabel) chooseLabel.textContent = record.dataUrl ? t("changeImage", "Change image") : t("chooseImage", "Choose image");
  };
  const updatePreviewIdentity = () => {
    const name = currentCharacter();
    previewMeter?.querySelector(".bb-character-card")?.classList.toggle("is-unselected", !name);
    const playerName = previewMeter?.querySelector(".bbDesignPreviewRows .item.isUser .name");
    if (playerName) playerName.textContent = name || t("previewPlayer", "Your character");
    const app = window.dpsApp || window._dpsApp;
    app?.updateBbCharacterCard?.();
  };
  const renderEditor = (readStored = true) => {
    syncScope();
    if (readStored) {
      editingStorageKey = activeKey();
      editingRecord = readRecord(editingStorageKey);
    }
    applyImageToMeter(previewMeter, editingRecord);
    showFileDetails(editingRecord);
    if (zoomInput) {
      zoomInput.min = editingRecord.fit === "cover" ? "100" : "80";
      zoomInput.value = String(Math.max(Number(zoomInput.min), Math.round(editingRecord.zoom * 100)));
    }
    if (rotationInput) rotationInput.value = String(Math.round(editingRecord.rotation));
    if (opacityInput) opacityInput.value = String(Math.round(editingRecord.opacity));
    document.querySelector(".bbDesignZoomValue")?.replaceChildren(`${Math.round(editingRecord.zoom * 100)}%`);
    document.querySelector(".bbDesignRotationValue")?.replaceChildren(`${Math.round(editingRecord.rotation)}°`);
    document.querySelector(".bbDesignOpacityValue")?.replaceChildren(`${Math.round(editingRecord.opacity)}%`);
    fitButtons.forEach((button) => {
      const selected = button.dataset.bbFit === editingRecord.fit;
      button.classList.toggle("isActive", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    updatePreviewIdentity();
  };
  const applyAll = () => {
    applyTheme();
    applyRuntimeImage();
    if (targetSelect) renderEditor();
  };
  const persistEditing = () => {
    const serialized = JSON.stringify(editingRecord);
    if (!safeSet(editingStorageKey || activeKey(), serialized)) {
      setStatus("imageFailed", "Could not save this image. Choose a smaller file.", true);
      return false;
    }
    applyRuntimeImage();
    renderEditor();
    return true;
  };
  const schedulePersist = () => {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      if (persistEditing()) setStatus("imageSaved", "Design saved locally.");
    }, 350);
  };
  const previewRage = document.createElement("span");
  previewRage.hidden = true;
  previewRage.className = "bbRage";
  previewMeter?.querySelector(".bbDesignPreviewHp")?.after(previewRage);
  const previewAnchor = document.createComment("image editor preview");
  previewMeter?.before(previewAnchor);
  const setTab = (name) => {
    if (previewMeter) {
      previewRage.hidden = name !== "themes";
      if (!previewRage.hidden) bbDrawRage(previewRage,240,99000,165000);
      if (name === "themes") document.querySelector(".bbThemeGrid")?.before(previewMeter);
      else previewAnchor.after(previewMeter);
    }
    tabs.forEach((button) => {
      const selected = button.dataset.bbDesignTab === name;
      button.classList.toggle("isActive", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    panes.forEach((pane) => { pane.hidden = pane.dataset.bbDesignPane !== name; });
  };
  const loadFile = async (file) => {
    if (!file) return;
    if (!/^image\/(?:png|jpeg|webp)$/i.test(file.type)) {
      setStatus("imageType", "Choose a PNG, JPG or WebP image.", true);
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setStatus("imageTooLarge", "This image is too large. Choose one under 25 MB.", true);
      return;
    }
    setStatus("imageProcessing", "Preparing image…");
    if (chooseButton) chooseButton.disabled = true;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      const scale = Math.min(1, 1280 / bitmap.width, 720 / bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { alpha: true });
      if (!context) throw new Error("Image processing is unavailable.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      bitmap = null;
      let dataUrl = canvas.toDataURL("image/webp", 0.8);
      if (dataUrl.length > 1_800_000) dataUrl = canvas.toDataURL("image/webp", 0.66);
      if (dataUrl.length > 2_500_000) throw new Error("compressed image exceeds local storage limit");
      const previous = editingRecord;
      editingRecord = { ...DEFAULTS, dataUrl, filename: file.name.slice(0, 120), sourceBytes: file.size };
      if (!persistEditing()) { editingRecord = previous; return; }
      setStatus("imageSaved", "Image saved locally.");
    } catch (error) {
      console.warn("Could not load DPS background image", error);
      setStatus(error?.message?.includes("storage limit") ? "imageTooLarge" : "imageFailed", "Could not load this image. Choose a smaller PNG, JPG or WebP file.", true);
    } finally {
      bitmap?.close?.();
      if (chooseButton) chooseButton.disabled = false;
    }
  };
  const picker = document.createElement("input");
  picker.type = "file";
  picker.accept = "image/png,image/jpeg,image/webp";
  picker.onchange = () => { void loadFile(picker.files[0]); picker.value = ""; };
  const section = document.querySelector("#settingsSection-bbDesign");
  if (chooseButton) {
    const hint = document.createElement("kbd");
    hint.textContent = "Ctrl + V";
    hint.style.cssText = "display:block;font:10px system-ui;opacity:.8";
    chooseButton.append(hint);
  }
  section?.addEventListener("paste", e => {
    const file = e.clipboardData?.files[0];
    if (file && !chooseButton.disabled) { e.preventDefault(); void loadFile(file); }
  });
  chooseButton?.addEventListener("click", async () => {
    if (chooseButton.disabled) return;
    setStatus("", "");
    chooseButton.disabled = true;
    try {
      const chooseBackgroundImage = window.javaBridge?.chooseBackgroundImage;
      if (typeof chooseBackgroundImage !== "function") {
        throw new Error("The native image picker is unavailable. Restart BB-AION 2 Stats and try again.");
      }
      const selected = await chooseBackgroundImage.call(window.javaBridge, t("chooseImage", "Choose a tracker background"));
      if (!selected) return;
      const binary = atob(selected.base64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
      await loadFile(new File([bytes], selected.fileName, { type: selected.mimeType }));
    } catch (error) {
      console.warn("Could not open the native background image picker", error);
      picker.click();
      setStatus("imageFailed", String(error?.message || error || "Could not open the image picker."), true);
    } finally {
      chooseButton.disabled = false;
    }
  });
  document.querySelector(".bbDesignRemove")?.addEventListener("click", () => {
    try { localStorage.removeItem(activeKey()); } catch {}
    editingRecord = { ...DEFAULTS };
    setStatus("imageRemoved", "Background image removed.");
    applyAll();
  });
  targetSelect?.addEventListener("change", () => {
    clearTimeout(saveTimer);
    if (editingStorageKey) persistEditing();
    safeSet(TARGET_KEY, targetSelect.value);
    setStatus("", "");
    renderEditor();
  });
  tabs.forEach((button) => button.addEventListener("click", () => setTab(button.dataset.bbDesignTab)));
  document.querySelectorAll("[data-bb-theme-choice]").forEach((button) => button.addEventListener("click", () => {
    if (!THEMES.has(button.dataset.bbThemeChoice)) return;
    safeSet(THEME_KEY, button.dataset.bbThemeChoice);
    applyTheme();
  }));
  const onRange = (input, field, output, formatter) => input?.addEventListener("input", () => {
    editingRecord[field] = Number(input.value);
    if (field === "zoom") editingRecord.zoom = Number(input.value) / 100;
    const value = field === "zoom" ? editingRecord.zoom * 100 : editingRecord[field];
    if (output) output.textContent = formatter(value);
    applyTransform(previewMeter?.querySelector(".bb-meter-user-art"), editingRecord);
    if (field === "opacity") {
      const fill = previewMeter?.querySelector(".bb-meter-user-fill");
      if (fill) fill.style.opacity = String(editingRecord.opacity / 100);
    }
    schedulePersist();
  });
  onRange(zoomInput, "zoom", document.querySelector(".bbDesignZoomValue"), (value) => `${Math.round(value)}%`);
  onRange(rotationInput, "rotation", document.querySelector(".bbDesignRotationValue"), (value) => `${Math.round(value)}°`);
  onRange(opacityInput, "opacity", document.querySelector(".bbDesignOpacityValue"), (value) => `${Math.round(value)}%`);
  fitButtons.forEach((button) => button.addEventListener("click", () => {
    const nextFit = button.dataset.bbFit === "cover" ? "cover" : "contain";
    if (nextFit !== editingRecord.fit) {
      editingRecord.fit = nextFit;
      editingRecord.zoom = 1;
      editingRecord.x = 0;
      editingRecord.y = 0;
      if (nextFit === "contain") editingRecord.rotation = 0;
    }
    editingRecord.fitVersion = 3;
    editingRecord.layoutVersion = 5;
    renderEditor(false);
    schedulePersist();
  }));
  document.querySelector(".bbDesignResetCrop")?.addEventListener("click", () => {
    editingRecord = { ...editingRecord, fit: "contain", fitVersion: 3, layoutVersion: 5, zoom: 1, rotation: 0, x: 0, y: 0, opacity: 74 };
    renderEditor(false);
    schedulePersist();
  });
  previewMeter?.addEventListener("pointerdown", (event) => {
    if (previewMeter.closest('[data-bb-design-pane="themes"]')) return;
    if (!editingRecord.dataUrl || event.button !== 0 || event.target.closest("button, input, select")) return;
    drag = { startX: event.clientX, startY: event.clientY, x: editingRecord.x, y: editingRecord.y };
    previewMeter.setPointerCapture?.(event.pointerId);
    previewMeter.classList.add("isDragging");
  });
  previewMeter?.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const rect = previewMeter.getBoundingClientRect();
    editingRecord.x = clamp(drag.x + ((event.clientX - drag.startX) / Math.max(1, rect.width)) * 100, -50, 50);
    editingRecord.y = clamp(drag.y + ((event.clientY - drag.startY) / Math.max(1, rect.height)) * 100, -50, 50);
    applyTransform(previewMeter.querySelector(".bb-meter-user-art"), editingRecord);
    schedulePersist();
  });
  const endDrag = () => {
    if (!drag) return;
    drag = null;
    previewMeter?.classList.remove("isDragging");
    persistEditing();
  };
  previewMeter?.addEventListener("pointerup", endDrag);
  previewMeter?.addEventListener("pointercancel", endDrag);
  if (previewMeter && typeof window.ResizeObserver === "function") {
    const previewResizeObserver = new window.ResizeObserver(() => {
      const image = previewMeter.querySelector(".bb-meter-user-art");
      if (image && !image.hidden) applyTransform(image, editingRecord);
    });
    previewResizeObserver.observe(previewMeter);
  }
  const onCharacterChanged = () => {
    if (targetSelect?.value === "character" && editingStorageKey) {
      clearTimeout(saveTimer);
      persistEditing();
    }
    syncScope();
    renderEditor();
    updatePreviewIdentity();
    applyRuntimeImage();
  };
  window.addEventListener("bbAionCharacterChanged", onCharacterChanged);
  window.addEventListener("storage", (event) => {
    if (event.key === "dpsMeter.userName" || event.key?.startsWith(PREFIX)) applyAll();
  });
  byId("characterNameInput")?.addEventListener("input", (event) => {
    if (!String(event.target?.value || "").trim() && targetSelect?.value === "character" && editingStorageKey) {
      clearTimeout(saveTimer);
      persistEditing();
      syncScope();
    }
    updatePreviewIdentity();
    applyRuntimeImage();
  });
  targetSelect && (targetSelect.value = safeGet(TARGET_KEY) === "character" ? "character" : "default");
  applyAll();
  window.bbAionDesign = { refreshForCharacter: applyAll };
})();
