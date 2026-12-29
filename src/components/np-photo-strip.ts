import {LitElement, css, html} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {deleteMedia, getMedia, saveMedia} from '../db/database.ts';
import {sharedStyles} from '../styles/shared.ts';
import type {MediaRecord} from '../types/models.ts';
import {formatBytes, generateId} from '../utils/format.ts';
import {icons} from '../utils/icons.ts';
import './np-camera-dialog.ts';
import type {NpCameraDialog} from './np-camera-dialog.ts';

interface LoadedPhoto {
  id: string;
  url: string;
  altText: string;
  caption?: string;
  sizeBytes: number;
  width: number;
  height: number;
}

@customElement('np-photo-strip')
export class NpPhotoStrip extends LitElement {
  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
        gap: 0.65rem;
      }
      .thumb {
        position: relative;
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        overflow: hidden;
        background: var(--bg-subtle);
      }
      .thumb button.open-btn {
        display: block;
        width: 100%;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        aspect-ratio: 4 / 3;
        min-height: 0;
      }
      .thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .thumb-caption {
        padding: 0.35rem 0.5rem;
        font-size: 0.78rem;
        color: var(--text-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .remove-btn {
        position: absolute;
        top: 6px;
        right: 6px;
        min-width: 30px;
        min-height: 30px;
        padding: 0.2rem;
        background: rgba(24, 21, 19, 0.78);
        color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.25);
        border-radius: var(--radius-xs);
      }
      .remove-btn:hover {
        background: var(--danger);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-top: 0.65rem;
      }
      .hidden-file {
        display: none;
      }
      .lightbox-img {
        max-width: 100%;
        max-height: 68dvh;
        width: auto;
        height: auto;
        margin: 0 auto;
        border-radius: var(--radius-sm);
        display: block;
      }
    `,
  ];

  @property({type: Array}) mediaIds: string[] = [];
  @property({type: Boolean}) editable = false;
  @property({type: String}) label = 'Photos';
  @property({type: String}) defaultAlt = 'Studio pottery photograph';

  @query('np-camera-dialog') private cameraDialog?: NpCameraDialog;
  @query('#file-upload') private fileInput?: HTMLInputElement;
  @query('#lightbox') private lightbox?: HTMLDialogElement;

  @state() private photos: LoadedPhoto[] = [];
  @state() private activePhoto: LoadedPhoto | null = null;

  private urlMap = new Map<string, string>();
  private lastLoadedKey = '';

  disconnectedCallback() {
    super.disconnectedCallback();
    this.revokeAllUrls();
  }

  updated(changed: Map<string, unknown>) {
    if (changed.has('mediaIds')) {
      const key = this.mediaIds.join(',');
      if (key !== this.lastLoadedKey) {
        this.lastLoadedKey = key;
        this.loadPhotos();
      }
    }
  }

  private revokeAllUrls() {
    this.urlMap.forEach((url) => URL.revokeObjectURL(url));
    this.urlMap.clear();
  }

  private async loadPhotos() {
    const keepIds = new Set(this.mediaIds);
    for (const [id, url] of this.urlMap.entries()) {
      if (!keepIds.has(id)) {
        URL.revokeObjectURL(url);
        this.urlMap.delete(id);
      }
    }

    const loaded: LoadedPhoto[] = [];
    for (const id of this.mediaIds) {
      const rec = await getMedia(id);
      if (!rec) continue;
      let url = this.urlMap.get(id);
      if (!url) {
        url = URL.createObjectURL(rec.blob);
        this.urlMap.set(id, url);
      }
      loaded.push({
        id: rec.id,
        url,
        altText: rec.altText || 'Studio photograph',
        caption: rec.caption,
        sizeBytes: rec.sizeBytes || rec.blob.size,
        width: rec.width,
        height: rec.height,
      });
    }
    this.photos = loaded;
  }

  private emitIds(nextIds: string[]) {
    this.dispatchEvent(
      new CustomEvent('media-change', {
        detail: nextIds,
        bubbles: true,
        composed: true,
      }),
    );
  }

  private async openCamera() {
    const saved = await this.cameraDialog?.openCapture(this.defaultAlt);
    if (saved) {
      this.emitIds([...this.mediaIds, saved.id]);
    }
  }

  private async handleFiles(e: Event) {
    const files = Array.from((e.target as HTMLInputElement).files || []);
    if (files.length === 0) return;

    const addedIds: string[] = [];
    for (const file of files) {
      const dims = await this.readImageDimensions(file);
      const saved: MediaRecord = await saveMedia({
        id: generateId('media'),
        blob: file,
        mimeType: file.type || 'image/jpeg',
        width: dims.width,
        height: dims.height,
        sizeBytes: file.size,
        altText: this.defaultAlt || file.name,
      });
      addedIds.push(saved.id);
    }
    (e.target as HTMLInputElement).value = '';
    if (addedIds.length > 0) {
      this.emitIds([...this.mediaIds, ...addedIds]);
    }
  }

  private readImageDimensions(blob: Blob): Promise<{width: number; height: number}> {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({width: img.naturalWidth, height: img.naturalHeight});
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({width: 0, height: 0});
      };
      img.src = url;
    });
  }

  private async removePhoto(id: string) {
    this.emitIds(this.mediaIds.filter((mid) => mid !== id));
    await deleteMedia(id).catch(() => {});
  }

  private openLightbox(photo: LoadedPhoto) {
    this.activePhoto = photo;
    this.updateComplete.then(() => {
      this.lightbox?.showModal();
    });
  }

  render() {
    if (!this.editable && this.photos.length === 0) {
      return null;
    }
    return html`
      <div class="field">
        ${this.editable ? html`<label>${this.label} <span class="muted small">(${this.photos.length})</span></label>` : null}

        ${this.photos.length > 0
          ? html`
              <div class="grid">
                ${this.photos.map(
                  (photo) => html`
                    <figure class="thumb" style="margin:0;">
                      <button
                        type="button"
                        class="open-btn"
                        aria-label=${`View larger photo: ${photo.altText}`}
                        @click=${() => this.openLightbox(photo)}
                      >
                        <img src=${photo.url} alt=${photo.altText} loading="lazy" />
                      </button>
                      ${photo.caption ? html`<figcaption class="thumb-caption">${photo.caption}</figcaption>` : null}
                      ${this.editable
                        ? html`
                            <button
                              type="button"
                              class="remove-btn"
                              aria-label=${`Remove photo: ${photo.altText}`}
                              @click=${() => this.removePhoto(photo.id)}
                            >
                              ${icons.close(14)}
                            </button>
                          `
                        : null}
                    </figure>
                  `,
                )}
              </div>
            `
          : this.editable
            ? html`<p class="muted small">No photos attached yet. Capture with your webcam or upload an image file.</p>`
            : null}

        ${this.editable
          ? html`
              <div class="actions">
                <button type="button" class="btn-secondary btn-sm" @click=${this.openCamera}>
                  ${icons.camera(15)} Capture Photo
                </button>
                <button type="button" class="btn-secondary btn-sm" @click=${() => this.fileInput?.click()}>
                  ${icons.upload(15)} Upload Photo
                </button>
                <input
                  id="file-upload"
                  class="hidden-file"
                  type="file"
                  accept="image/*"
                  multiple
                  @change=${this.handleFiles}
                />
              </div>
              <np-camera-dialog></np-camera-dialog>
            `
          : null}

        <dialog id="lightbox" data-size="wide" aria-label="Full size photograph viewer">
          <div class="dialog-header">
            <h2>${this.activePhoto?.caption || this.activePhoto?.altText || 'Photo'}</h2>
            <button
              type="button"
              class="btn-ghost btn-icon"
              aria-label="Close photo viewer"
              @click=${() => this.lightbox?.close()}
            >
              ${icons.close(18)}
            </button>
          </div>
          <div class="dialog-body">
            ${this.activePhoto
              ? html`
                  <img class="lightbox-img" src=${this.activePhoto.url} alt=${this.activePhoto.altText} />
                  <div class="meta-line">
                    <span>${this.activePhoto.altText}</span>
                    ${this.activePhoto.width
                      ? html`<span class="meta-sep" aria-hidden="true">·</span><span class="mono">${this.activePhoto.width} × ${this.activePhoto.height}px</span>`
                      : null}
                    <span class="meta-sep" aria-hidden="true">·</span>
                    <span class="mono">${formatBytes(this.activePhoto.sizeBytes)}</span>
                  </div>
                `
              : null}
          </div>
        </dialog>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-photo-strip': NpPhotoStrip;
  }
}
