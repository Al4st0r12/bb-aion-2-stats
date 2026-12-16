(() => {
  "use strict";

  const PREFIX = "bbAion.dps.design.v1";
  const THEME_KEY = `${PREFIX}.theme`;
  const TARGET_KEY = `${PREFIX}.target`;
  const THEMES = new Set(["abyss", "shugo", "dimension", "frost", "emerald"]);
  const DEFAULTS = Object.freeze({ dataUrl: "", filename: "", sourceBytes: 0, fit: "cover", zoom: 1, rotation: 0, x: 0, y: 0, opacity: 74 });
  const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));
  const t = (key, fallback) => window.i18n?.t?.(`bbDesign.${key}`, fallback) || fallback;
  const byId = (id) => document.getElementById(id);
  const chooseButton = document.querySelector(".bbDesignChoose");
  const stage = document.querySelector(".bbDesignStage");
  const stageImage = document.querySelector(".bbDesignStageImage");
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
      return {
        ...DEFAULTS,
        ...value,
        fit: value.fit === "contain" ? "contain" : "cover",
        zoom: clamp(value.zoom, 0.8, 2.4),
        rotation: clamp(value.rotation, -180, 180),
        x: clamp(value.x, -50, 50),
        y: clamp(value.y, -50, 50),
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
    image.style.transform = `translate3d(${record.x}%, ${record.y}%, 0) scale(${record.zoom}) rotate(${record.rotation}deg)`;
  };
  const applyTheme = () => {
    const theme = readTheme();
    document.documentElement.dataset.bbTheme = theme;
    document.querySelectorAll("[data-bb-theme-choice]").forEach((button) => {
      const selected = button.dataset.bbThemeChoice === theme;
      button.classList.toggle("isActive", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  };
  const applyRuntimeImage = () => {
    const card = document.querySelector(".bb-character-card");
    if (!card) return;
    let image = card.querySelector(".bb-card-user-art");
    if (!image) {
      image = document.createElement("img");
      image.className = "bb-card-user-art";
      image.alt = "";
      image.setAttribute("aria-hidden", "true");
      image.draggable = false;
      card.prepend(image);
    }
    const record = runtimeRecord();
    if (!record.dataUrl) {
      image.hidden = true;
      image.removeAttribute("src");
      card.classList.remove("has-user-image");
      return;
    }
    if (image.src !== record.dataUrl) image.src = record.dataUrl;
    image.hidden = false;
    applyTransform(image, record);
    card.classList.add("has-user-image");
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
      if (record.dataUrl) applyTransform(thumbnail, record);
      if (!record.dataUrl) thumbnail.removeAttribute("src");
    }
    const removeButton = document.querySelector(".bbDesignRemove");
    if (removeButton) removeButton.disabled = !record.dataUrl;
    const chooseLabel = document.querySelector(".bbDesignChoose span");
    if (chooseLabel) chooseLabel.textContent = record.dataUrl ? t("changeImage", "Change image") : t("chooseImage", "Choose image");
  };
  const updatePreviewIdentity = () => {
    const name = currentCharacter();
    const app = window.dpsApp || window._dpsApp;
    const connectedServer = Number(app?.USER_SERVER) > 0;
    const nameEl = document.querySelector(".bbDesignPreviewName");
    const metaEl = document.querySelector(".bbDesignPreviewMeta");
    const stateEl = document.querySelector(".bbDesignPreviewState");
    if (nameEl) nameEl.textContent = name || t("recognizingCharacter", "Character is being recognized");
    if (metaEl) metaEl.textContent = connectedServer
      ? t("waitingForRegion", "Detecting region")
      : t("waitingForConnection", "Server and region are being detected. Waiting for connection.");
    if (stateEl) stateEl.textContent = name ? t("selected", "CHARACTER SELECTED") : t("waiting", "WAITING FOR CHARACTER");
    document.querySelector(".bbDesignPreviewCard")?.classList.toggle("isUnselected", !name);
  };
  const renderEditor = (readStored = true) => {
    syncScope();
    if (readStored) {
      editingStorageKey = activeKey();
      editingRecord = readRecord(editingStorageKey);
    }
    if (stageImage) {
      stageImage.hidden = !editingRecord.dataUrl;
      if (editingRecord.dataUrl && stageImage.src !== editingRecord.dataUrl) stageImage.src = editingRecord.dataUrl;
      if (!editingRecord.dataUrl) stageImage.removeAttribute("src");
      applyTransform(stageImage, editingRecord);
    }
    stage?.classList.toggle("hasImage", !!editingRecord.dataUrl);
    showFileDetails(editingRecord);
    if (zoomInput) zoomInput.value = String(Math.round(editingRecord.zoom * 100));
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
  const setTab = (name) => {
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
      bitmap = await createImageBitmap(file);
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
      editingRecord = { ...DEFAULTS, dataUrl, filename: file.name.slice(0, 120), sourceBytes: file.size };
      if (!persistEditing()) return;
      setStatus("imageSaved", "Image saved locally.");
    } catch (error) {
      console.warn("Could not load DPS background image", error);
      setStatus(error?.message?.includes("storage limit") ? "imageTooLarge" : "imageFailed", "Could not load this image. Choose a smaller PNG, JPG or WebP file.", true);
    } finally {
      bitmap?.close?.();
      if (chooseButton) chooseButton.disabled = false;
    }
  };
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
    applyTransform(stageImage, editingRecord);
    schedulePersist();
  });
  onRange(zoomInput, "zoom", document.querySelector(".bbDesignZoomValue"), (value) => `${Math.round(value)}%`);
  onRange(rotationInput, "rotation", document.querySelector(".bbDesignRotationValue"), (value) => `${Math.round(value)}°`);
  onRange(opacityInput, "opacity", document.querySelector(".bbDesignOpacityValue"), (value) => `${Math.round(value)}%`);
  fitButtons.forEach((button) => button.addEventListener("click", () => {
    editingRecord.fit = button.dataset.bbFit === "contain" ? "contain" : "cover";
    renderEditor(false);
    schedulePersist();
  }));
  document.querySelector(".bbDesignResetCrop")?.addEventListener("click", () => {
    editingRecord = { ...editingRecord, fit: "cover", zoom: 1, rotation: 0, x: 0, y: 0, opacity: 74 };
    renderEditor(false);
    schedulePersist();
  });
  stage?.addEventListener("pointerdown", (event) => {
    if (!editingRecord.dataUrl || event.button !== 0) return;
    drag = { startX: event.clientX, startY: event.clientY, x: editingRecord.x, y: editingRecord.y };
    stage.setPointerCapture?.(event.pointerId);
    stage.classList.add("isDragging");
  });
  stage?.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const rect = stage.getBoundingClientRect();
    editingRecord.x = clamp(drag.x + ((event.clientX - drag.startX) / Math.max(1, rect.width)) * 100, -50, 50);
    editingRecord.y = clamp(drag.y + ((event.clientY - drag.startY) / Math.max(1, rect.height)) * 100, -50, 50);
    applyTransform(stageImage, editingRecord);
    schedulePersist();
  });
  const endDrag = () => {
    if (!drag) return;
    drag = null;
    stage?.classList.remove("isDragging");
    persistEditing();
  };
  stage?.addEventListener("pointerup", endDrag);
  stage?.addEventListener("pointercancel", endDrag);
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
