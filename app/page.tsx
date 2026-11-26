"use client";

import { ChangeEvent, DragEvent, useEffect, useRef, useState } from "react";

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const maxSize = 10 * 1024 * 1024;

type UploadStatus = "idle" | "ready" | "uploading" | "success" | "error";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [message, setMessage] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function selectFile(nextFile: File | null) {
    setCopied(false);
    setUrl("");
    setMessage("");

    if (!nextFile) {
      setFile(null);
      setPreviewUrl("");
      setStatus("idle");
      return;
    }

    if (!allowedTypes.includes(nextFile.type)) {
      setFile(null);
      setPreviewUrl("");
      setStatus("error");
      setMessage("Choose a JPG, PNG or WebP image.");
      return;
    }

    if (nextFile.size > maxSize) {
      setFile(null);
      setPreviewUrl("");
      setStatus("error");
      setMessage("The image must be 10 MB or smaller.");
      return;
    }

    setFile(nextFile);
    setPreviewUrl(URL.createObjectURL(nextFile));
    setStatus("ready");
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    selectFile(event.target.files?.[0] ?? null);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.prevent.preventDefault();
    setDragActive(false);
    selectFile(event.dataTransfer.files?.[0] ?? null);
  }

  async function handleUpload() {
    if (!file) {
      setStatus("error");
      setMessage("Choose an approved image first.");
      return;
    }

    setStatus("uploading");
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Image upload failed.");
      }

      setUrl(data.url);
      setStatus("success");
      setMessage("Your public image link is ready.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Image upload failed.");
    }
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setMessage("Image URL copied.");
    } catch {
      setMessage("Copy was blocked. Select and copy the URL manually.");
    }
  }

  function removeFile() {
    setFile(null);
    setPreviewUrl("");
    setUrl("");
    setStatus("idle");
    setMessage("");
    setCopied(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function formatSize(bytes: number) {
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <main className="shell">
      <section className="workspace" aria-labelledby="page-title">
        <header className="topbar">
          <a className="brand" href="/" aria-label="ACGPN Media Uploader home">
            <span className="brand-mark" aria-hidden="true">A</span>
            <span>
              <strong>ACGPN</strong>
              <small>Internal media tool</small>
            </span>
          </a>
          <span className="status-pill"><span aria-hidden="true" /> Ready to upload</span>
        </header>

        <div className="content">
          <div className="intro">
            <p className="eyebrow">Campaign assets</p>
            <h1 id="page-title">Upload campaign image</h1>
            <p>Get a public direct link for approved artwork before it is scheduled or published.</p>
          </div>

          <div
            className={`dropzone ${dragActive ? "drag-active" : ""} ${file ? "has-file" : ""}`}
            role="button"
            tabIndex={0}
            aria-label="Choose an image or drop one here"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragActive(false);
            }}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              className="file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleInput}
              aria-label="Choose campaign image"
            />

            {file && previewUrl ? (
              <div className="preview-layout">
                <img className="preview-image" src={previewUrl} alt="Selected campaign image preview" />
                <div className="preview-details">
                  <div>
                    <span className="preview-label">Selected image</span>
                    <strong>{file.name}</strong>
                    <span>{formatSize(file.size)}</span>
                  </div>
                  <button
                    className="icon-button"
                    type="button"
                    onClick={(event) => { event.stopPropagation(); removeFile(); }}
                    aria-label="Remove selected image"
                    title="Remove image"
                  >
                    ×
                  </button>
                </div>
              </div>
            ) : (
              <div className="dropzone-content">
                <span className="upload-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v3A2.5 2.5 0 007.5 20h9a2.5 2.5 0 002.5-2.5v-3" /></svg>
                </span>
                <div>
                  <strong>Drop an image here</strong>
                  <span>or <u>browse your files</u></span>
                </div>
                <small>JPG, PNG or WebP · 10 MB maximum</small>
              </div>
            )}
          </div>

          {status === "error" && (
            <div className="notice error" role="alert">
              <span aria-hidden="true">!</span>
              <p>{message}</p>
            </div>
          )}

          {status === "success" && url && (
            <div className="success-card" aria-live="polite">
              <div className="success-heading">
                <span className="success-icon" aria-hidden="true">✓</span>
                <div>
                  <strong>Public image link ready</strong>
                  <p>{message}</p>
                </div>
              </div>
              <div className="url-row">
                <label htmlFor="image-url">Image URL</label>
                <div>
                  <input id="image-url" readOnly value={url} onFocus={(event) => event.target.select()} />
                  <button type="button" className="copy-button" onClick={copyUrl}>
                    {copied ? "Copied" : "Copy link"}
                  </button>
                </div>
              </div>
              <div className="success-actions">
                <a href={url} target="_blank" rel="noreferrer">Open image <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          )}

          {status !== "success" && (
            <div className="actions">
              <button
                type="button"
                className="primary-button"
                disabled={!file || status === "uploading"}
                onClick={handleUpload}
              >
                {status === "uploading" ? (
                  <><span className="spinner" aria-hidden="true" /> Uploading…</>
                ) : (
                  <>Upload and get link <span aria-hidden="true">→</span></>
                )}
              </button>
            </div>
          )}

          <footer>
            <span className="footer-icon" aria-hidden="true">⊙</span>
            <p><strong>Public upload notice</strong> Only upload material approved for public release. URLs are public and should not be shared until approved.</p>
          </footer>
        </div>
      </section>
    </main>
  );
}
