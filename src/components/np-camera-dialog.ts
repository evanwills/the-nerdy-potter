import {LitElement, css, html} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';
import {saveMedia} from '../db/database.ts';
import {sharedStyles} from '../styles/shared.ts';
import type {MediaRecord} from '../types/models.ts';
import {formatBytes, generateId} from '../utils/format.ts';
import {icons} from '../utils/icons.ts';

@customElement('np-camera-dialog')
export class NpCameraDialog extends LitElement {
  static styles = [
    sharedStyles,
    css`
      .stage {
        position: relative;
        width: 100%;
        aspect-ratio: 4 / 3;
        background: #14110f;
        border-radius: var(--radius-md);
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      video,
      img.preview {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .cam-message {
        color: #f3ede5;
        padding: 1.5rem;
        text-align: center;
        max-width: 40ch;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.75rem;
      }
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
        align-items: center;
        justify-content: space-between;
      }
      .toolbar select {
        flex: 1 1 200px;
        max-width: 300px;
      }
      .hidden-input {
        display: none;
      }
    `,
  ];

  @query('dialog') private dialogEl!: HTMLDialogElement;
  @query('video') private videoEl?: HTMLVideoElement;
  @query('#fallback-file') private fileInput?: HTMLInputElement;

  @state() private devices: MediaDeviceInfo[] = [];
  @state() private selectedDeviceId = '';
  @state() private cameraError = '';
  @state() private capturedBlob: Blob | null = null;
  @state() private capturedUrl = '';
  @state() private capturedWidth = 0;
  @state() private capturedHeight = 0;
  @state() private quality = 0.85;
  @state() private altText = '';
  @state() private caption = '';
  @state() private saving = false;
  @state() private streamActive = false;

  private stream: MediaStream | null = null;
  private resolver?: (media: MediaRecord | null) => void;

  disconnectedCallback() {
    super.disconnectedCallback();
    this.stopStream();
    this.clearCapturedPreview();
  }

  public openCapture(defaultAlt = 'Studio pottery photograph'): Promise<MediaRecord | null> {
    this.cameraError = '';
    this.clearCapturedPreview();
    this.altText = defaultAlt;
    this.caption = '';
    this.saving = false;

    this.updateComplete.then(() => {
      if (!this.dialogEl.open) {
        this.dialogEl.showModal();
      }
      this.startCamera();
    });

    return new Promise((resolve) => {
      this.resolver = resolve;
    });
  }

  private stopStream() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.streamActive = false;
  }

  private clearCapturedPreview() {
    if (this.capturedUrl) {
      URL.revokeObjectURL(this.capturedUrl);
    }
    this.capturedUrl = '';
    this.capturedBlob = null;
    this.capturedWidth = 0;
    this.capturedHeight = 0;
  }

  private async startCamera(deviceId?: string) {
    this.stopStream();
    this.cameraError = '';

    if (!navigator.mediaDevices?.getUserMedia) {
      this.cameraError = 'Camera access is not available in this browser. You can upload a photo file instead.';
      return;
    }

    try {
      const videoConstraints: MediaTrackConstraints = deviceId
        ? {deviceId: {exact: deviceId}, width: {ideal: 1600}, height: {ideal: 1200}}
        : {facingMode: {ideal: 'environment'}, width: {ideal: 1600}, height: {ideal: 1200}};

      this.stream = await navigator.mediaDevices.getUserMedia({video: videoConstraints, audio: false});
      this.streamActive = true;

      const allDevices = await navigator.mediaDevices.enumerateDevices();
      this.devices = allDevices.filter((d) => d.kind === 'videoinput');
      const activeTrack = this.stream.getVideoTracks()[0];
      const settings = activeTrack?.getSettings();
      if (settings?.deviceId) {
        this.selectedDeviceId = settings.deviceId;
      }

      await this.updateComplete;
      if (this.videoEl) {
        this.videoEl.srcObject = this.stream;
        await this.videoEl.play().catch(() => {});
      }
    } catch (err) {
      const name = (err as Error)?.name || '';
      if (name === 'NotAllowedError') {
        this.cameraError = 'Camera permission was declined. Allow camera access in browser settings or upload a photo file below.';
      } else if (name === 'NotFoundError') {
        this.cameraError = 'No camera was detected on this device. Upload a photo file instead.';
      } else {
        this.cameraError = 'Could not start the camera. You can retry or upload a photo file instead.';
      }
    }
  }

  private async switchCamera(deviceId: string) {
    this.selectedDeviceId = deviceId;
    await this.startCamera(deviceId);
  }

  private async cycleCamera() {
    if (this.devices.length < 2) return;
    const idx = this.devices.findIndex((d) => d.deviceId === this.selectedDeviceId);
    const next = this.devices[(idx + 1) % this.devices.length];
    await this.switchCamera(next.deviceId);
  }

  private async captureStill() {
    if (!this.videoEl || !this.streamActive) return;
    const w = this.videoEl.videoWidth || 1280;
    const h = this.videoEl.videoHeight || 960;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(this.videoEl, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', this.quality),
    );
    if (!blob) return;

    this.stopStream();
    this.clearCapturedPreview();
    this.capturedBlob = blob;
    this.capturedUrl = URL.createObjectURL(blob);
    this.capturedWidth = w;
    this.capturedHeight = h;
  }

  private async handleFallbackFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.stopStream();
    this.clearCapturedPreview();
    this.capturedBlob = file;
    this.capturedUrl = URL.createObjectURL(file);

    const img = new Image();
    img.onload = () => {
      this.capturedWidth = img.naturalWidth;
      this.capturedHeight = img.naturalHeight;
    };
    img.src = this.capturedUrl;
    (e.target as HTMLInputElement).value = '';
  }

  private retake() {
    this.clearCapturedPreview();
    this.startCamera(this.selectedDeviceId || undefined);
  }

  private async saveAndUse() {
    if (!this.capturedBlob || this.saving) return;
    this.saving = true;
    try {
      const saved = await saveMedia({
        id: generateId('media'),
        blob: this.capturedBlob,
        mimeType: this.capturedBlob.type || 'image/jpeg',
        width: this.capturedWidth,
        height: this.capturedHeight,
        sizeBytes: this.capturedBlob.size,
        caption: this.caption.trim() || undefined,
        altText: this.altText.trim() || 'Studio photograph',
      });
      this.finish(saved);
    } catch {
      this.cameraError = 'Failed to save photograph to IndexedDB.';
      this.saving = false;
    }
  }

  private finish(result: MediaRecord | null) {
    this.stopStream();
    this.clearCapturedPreview();
    if (this.dialogEl?.open) {
      this.dialogEl.close();
    }
    const resolve = this.resolver;
    this.resolver = undefined;
    resolve?.(result);
  }

  private handleCancel(e: Event) {
    e.preventDefault();
    this.finish(null);
  }

  render() {
    return html`
      <dialog
        aria-labelledby="camera-title"
        @cancel=${this.handleCancel}
      >
        <div class="dialog-header">
          <h2 id="camera-title">Capture Studio Photo</h2>
          <button
            type="button"
            class="btn-ghost btn-icon"
            aria-label="Close camera"
            @click=${() => this.finish(null)}
          >
            ${icons.close(18)}
          </button>
        </div>

        <div class="dialog-body">
          <div class="stage">
            ${this.capturedUrl
              ? html`<img class="preview" src=${this.capturedUrl} alt=${this.altText || 'Captured preview'} />`
              : this.cameraError
                ? html`
                    <div class="cam-message" role="alert">
                      <p>${this.cameraError}</p>
                      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; justify-content:center;">
                        <button type="button" class="btn-secondary" @click=${() => this.startCamera()}>
                          Retry Camera
                        </button>
                        <button type="button" class="btn-primary" @click=${() => this.fileInput?.click()}>
                          ${icons.upload(16)} Choose Photo File
                        </button>
                      </div>
                    </div>
                  `
                : html`<video autoplay playsinline muted aria-label="Live camera viewfinder"></video>`}
          </div>

          <input
            id="fallback-file"
            class="hidden-input"
            type="file"
            accept="image/*"
            capture="environment"
            @change=${this.handleFallbackFile}
          />

          ${!this.capturedUrl
            ? html`
                <div class="toolbar">
                  ${this.devices.length > 1
                    ? html`
                        <select
                          aria-label="Select camera"
                          .value=${this.selectedDeviceId}
                          @change=${(e: Event) => this.switchCamera((e.target as HTMLSelectElement).value)}
                        >
                          ${this.devices.map(
                            (d, i) => html`
                              <option value=${d.deviceId}>
                                ${d.label || `Camera ${i + 1}`}
                              </option>
                            `,
                          )}
                        </select>
                        <button
                          type="button"
                          class="btn-secondary btn-sm"
                          @click=${this.cycleCamera}
                        >
                          ${icons.switchCam(15)} Switch
                        </button>
                      `
                    : html`<span class="muted small">Photos are stored locally in IndexedDB as binary blobs.</span>`}

                  <button
                    type="button"
                    class="btn-ghost btn-sm"
                    @click=${() => this.fileInput?.click()}
                  >
                    ${icons.upload(15)} Upload File
                  </button>
                </div>

                <div class="field-row">
                  <div class="field">
                    <label for="cam-quality">JPEG quality</label>
                    <select
                      id="cam-quality"
                      .value=${String(this.quality)}
                      @change=${(e: Event) => (this.quality = Number((e.target as HTMLSelectElement).value))}
                    >
                      <option value="0.72">Compact (72% — saves storage)</option>
                      <option value="0.85">Balanced (85% — recommended)</option>
                      <option value="0.94">High detail (94%)</option>
                    </select>
                  </div>
                </div>
              `
            : html`
                <div class="meta-line">
                  <span class="mono">${this.capturedWidth} × ${this.capturedHeight}px</span>
                  <span class="meta-sep" aria-hidden="true">·</span>
                  <span class="mono">${this.capturedBlob ? formatBytes(this.capturedBlob.size) : ''}</span>
                </div>
                <div class="field">
                  <label for="cam-alt">Accessible description (alt text)</label>
                  <input
                    id="cam-alt"
                    type="text"
                    .value=${this.altText}
                    @input=${(e: Event) => (this.altText = (e.target as HTMLInputElement).value)}
                    placeholder="e.g., Tenmoku mug after Cone 6 glaze firing"
                  />
                </div>
                <div class="field">
                  <label for="cam-caption">Caption (optional)</label>
                  <input
                    id="cam-caption"
                    type="text"
                    .value=${this.caption}
                    @input=${(e: Event) => (this.caption = (e.target as HTMLInputElement).value)}
                    placeholder="Optional note displayed under photo"
                  />
                </div>
              `}
        </div>

        <div class="dialog-footer">
          <button type="button" class="btn-secondary" @click=${() => this.finish(null)}>
            Cancel
          </button>
          ${this.capturedUrl
            ? html`
                <button type="button" class="btn-secondary" @click=${this.retake}>
                  Retake
                </button>
                <button
                  type="button"
                  class="btn-primary"
                  ?disabled=${this.saving}
                  @click=${this.saveAndUse}
                >
                  ${this.saving ? 'Saving...' : 'Use Photo'}
                </button>
              `
            : html`
                <button
                  type="button"
                  class="btn-primary"
                  ?disabled=${!this.streamActive}
                  @click=${this.captureStill}
                >
                  ${icons.camera(17)} Take Photo
                </button>
              `}
        </div>
      </dialog>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-camera-dialog': NpCameraDialog;
  }
}
