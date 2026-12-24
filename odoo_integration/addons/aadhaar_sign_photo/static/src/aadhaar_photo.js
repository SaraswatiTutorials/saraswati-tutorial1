/**
 * Odoo Sign has no photo field. The template uses a custom field of type
 * Signature named "Aadhaar Photo", but Odoo's signature window shrinks an image
 * to the width of the phone screen (about 343 px) and also accepts a typed name.
 *
 * For that field only, tapping the box opens the camera / gallery instead, and
 * the photo is placed at up to PHOTO_WIDTH pixels. Every other field is untouched.
 * The box shows a large upload button, and a shortcut button stays on screen from
 * page 1 until the box is in view or has a photo.
 * The photo is never saved as the signer's own signature.
 *
 * The field is recognised by its name: keep it "Aadhaar Photo" in
 * Sign > Configuration > Fields.
 */
import { AlertDialog } from "@web/core/confirmation_dialog/confirmation_dialog";
import { _t } from "@web/core/l10n/translation";
import { patch } from "@web/core/utils/patch";
import { SignablePDFIframe } from "@sign/components/sign_request/signable_PDF_iframe";

const FIELD_NAME = "aadhaar photo";
// The server walks every pixel in Python when it makes the PDF, so not larger
const PHOTO_WIDTH = 1400;
const MIN_PHOTO_SIDE = 500;

const isAadhaarPhoto = (type) =>
    type?.item_type === "signature" && (type.name || "").trim().toLowerCase() === FIELD_NAME;

/** Opens the camera / gallery; resolves to the chosen file, or null. */
function choosePhoto() {
    return new Promise((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        // Naming the formats makes iPhones convert HEIC photos to JPEG
        input.accept = "image/jpeg,image/png,image/webp";
        input.className = "d-none o_aadhaar_photo_input";
        const done = (file) => {
            input.remove();
            resolve(file);
        };
        input.addEventListener("change", () => done(input.files[0] || null));
        input.addEventListener("cancel", () => done(null));
        document.querySelectorAll(".o_aadhaar_photo_input").forEach((el) => el.remove());
        document.body.append(input);
        input.click();
    });
}

async function readImage(file) {
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** The whole photo, centred on white in the shape of the box, as a JPEG data URL. */
function fitPhoto(image, boxRatio) {
    const { naturalWidth: w, naturalHeight: h } = image;
    const width = Math.round(Math.min(PHOTO_WIDTH, Math.max(w, h * boxRatio)));
    const height = Math.round(width / boxRatio);
    const scale = Math.min(width / w, height / h);
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width, height });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
    return canvas.toDataURL("image/jpeg", 0.88);
}

const BUTTON_STYLE =
    "background:#0b63ce;color:#fff;font-family:Helvetica,Arial,sans-serif;font-weight:bold;" +
    "border:0;border-radius:99px;white-space:nowrap;cursor:pointer;";

function makeElement(tag, style, text) {
    const el = document.createElement(tag);
    el.style.cssText = style;
    el.textContent = text;
    return el;
}

patch(SignablePDFIframe.prototype, {
    enableCustom(signItem) {
        super.enableCustom(signItem);
        const { data, el } = signItem;
        if (
            isAadhaarPhoto(this.signItemTypesById[data.type_id]) &&
            !this.readonly &&
            !data.value &&
            data.responsible === this.currentRole
        ) {
            this.aadhaarPhotoItem = signItem;
            this.showUploadButton(el);
        }
    },

    postRender() {
        super.postRender();
        if (this.aadhaarPhotoItem) {
            this.addPhotoShortcut(this.aadhaarPhotoItem.el);
        }
    },

    /** Sizes are in em: Odoo scales the font of each box with the page zoom. */
    showUploadButton(el) {
        const content = makeElement(
            "span",
            "position:absolute;inset:0;display:flex;flex-direction:column;gap:1.4em;" +
                "align-items:center;justify-content:center;pointer-events:none;",
            ""
        );
        content.append(
            makeElement(
                "span",
                `${BUTTON_STYLE}font-size:2.7em;padding:.7em 1.2em;`,
                _t("Upload Aadhaar photo")
            ),
            makeElement(
                "span",
                "color:#333;font:2.1em Helvetica,Arial,sans-serif;",
                _t("Take a photo or choose from gallery")
            )
        );
        el.setAttribute("aria-label", _t("Upload Aadhaar photo"));
        el.replaceChildren(content);
    },

    addPhotoShortcut(el) {
        // On a computer keep clear of the fields in the middle of the page
        const isWide = this.root.defaultView.innerWidth > 767;
        const button = makeElement(
            "button",
            `${BUTTON_STYLE}position:fixed;z-index:9998;font-size:16px;padding:12px 22px;` +
                (isWide
                    ? "right:28px;bottom:24px;"
                    : "left:50%;bottom:52px;transform:translateX(-50%);") +
                "box-shadow:0 2px 10px rgba(0,0,0,.4);",
            _t("Upload Aadhaar photo")
        );
        button.type = "button";
        button.classList.add("o_aadhaar_photo_shortcut");
        button.addEventListener("click", () => {
            this.refreshSignItems();
            el.scrollIntoView({ block: "center" });
            this.addAadhaarPhoto(el);
        });
        this.root.body.append(button);
        this.aadhaarPhotoShortcut = button;
        const observer = new this.root.defaultView.IntersectionObserver((entries) => {
            const boxInView = entries.at(-1).isIntersecting;
            button.style.display = boxInView || el.dataset.signature ? "none" : "";
        });
        observer.observe(el);
        this.cleanupFns.push(() => observer.disconnect());
    },

    handleSignatureDialogClick(signatureItem, signItemType) {
        if (!isAadhaarPhoto(signItemType)) {
            return super.handleSignatureDialogClick(signatureItem, signItemType);
        }
        return this.addAadhaarPhoto(signatureItem);
    },

    async addAadhaarPhoto(signatureItem) {
        const file = await choosePhoto();
        if (!file) {
            return;
        }
        let image;
        try {
            image = await readImage(file);
        } catch {
            return this.aadhaarPhotoError(
                _t("This file could not be opened as a photo. Please choose a JPG or PNG photo.")
            );
        }
        if (Math.max(image.naturalWidth, image.naturalHeight) < MIN_PHOTO_SIDE) {
            return this.aadhaarPhotoError(
                _t("This photo is too small to read. Please take a clear photo of your Aadhaar card.")
            );
        }
        this.refreshSignItems();
        const { width, height } = signatureItem.getBoundingClientRect();
        this.fillItemWithSignature(signatureItem, fitPhoto(image, width / height));
        signatureItem.append(
            makeElement(
                "span",
                `${BUTTON_STYLE}position:absolute;right:0;top:calc(100% + .4em);` +
                    "font-size:1.9em;padding:.4em 1em;",
                _t("Change photo")
            )
        );
        if (this.aadhaarPhotoShortcut) {
            this.aadhaarPhotoShortcut.style.display = "none";
        }
        this.handleInput();
    },

    aadhaarPhotoError(body) {
        this.dialog.add(AlertDialog, { title: _t("Aadhaar photo"), body });
    },
});
