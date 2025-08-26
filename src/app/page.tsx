"use client";

import { useState, useEffect } from "react";
import { useSession, signIn } from "next-auth/react";
import { FiUpload, FiSend, FiCheckCircle, FiXCircle } from "react-icons/fi";
import styles from "./page.module.css";

export default function Home() {
  const { data: session } = useSession();
  const [file, setFile] = useState<File | null>(null);
  const [fileObjectURL, setFileObjectURL] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<
    { from: "user" | "bot"; text: string }[]
  >([]);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      if (fileObjectURL) {
        URL.revokeObjectURL(fileObjectURL);
      }
      setFileObjectURL(URL.createObjectURL(selectedFile));
    }
  };

  useEffect(() => {
    return () => {
      if (fileObjectURL) {
        URL.revokeObjectURL(fileObjectURL);
      }
    };
  }, [fileObjectURL]);

  const handleSendMessage = async () => {
    if (!message || isSending) return;
    setIsSending(true);
    setChatHistory((prev) => [...prev, { from: "user", text: message }]);
    setMessage("");

    const formData = new FormData();
    formData.append("message", message);
    if (file) {
      formData.append("file", file);
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      setChatHistory((prev) => [...prev, { from: "bot", text: data.text }]);
    } catch (error) {
      console.error("Error sending message:", error);
      setChatHistory((prev) => [
        ...prev,
        { from: "bot", text: "Sorry, something went wrong." },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload", true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percentComplete = (event.loaded / event.total) * 100;
        setProgress(percentComplete);
      }
    };

    xhr.onload = () => {
      setUploading(false);
      setProgress(0);
      // Handle success
    };

    xhr.onerror = () => {
      setUploading(false);
      setProgress(0);
      // Handle error
    };

    xhr.send(formData);
  };

  if (!session) {
    return (
      <div>
        <p>You must be signed in to upload files.</p>
        <button onClick={() => signIn()}>Sign in</button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.mainContent}>
        <div className={styles.documentReview}>
          <h1 className={styles.title}>Document Review</h1>
          <div className={styles.mb6}>
            <label htmlFor="file-upload" className={styles.fileUploadLabel}>
              <span className={styles.fileUploadIcon}>
                <FiUpload />
              </span>
              <span className={styles.fileUploadText}>
                {file ? file.name : "Drop files to Attach, or browse"}
              </span>
              <input
                id="file-upload"
                name="file-upload"
                type="file"
                className={styles.hidden}
                onChange={handleFileChange}
              />
            </label>
          </div>
          {uploading && <progress value={progress} max="100" />}
          {file && (
            <div className={styles.previewContainer}>
              <h2 className={styles.previewTitle}>File Preview</h2>
              <iframe
                src={fileObjectURL}
                className={styles.previewIframe}
              />
            </div>
          )}
        </div>
        <div className={styles.buttonContainer}>
          <button className={`${styles.button} ${styles.approveButton}`} onClick={handleUpload} disabled={!file || uploading}>
            <FiCheckCircle className={styles.buttonIcon} />
            {uploading ? `Uploading... ${progress.toFixed(2)}%` : "Approve and Upload"}
          </button>
          <button className={`${styles.button} ${styles.rejectButton}`}>
            <FiXCircle className={styles.buttonIcon} />
            Reject
          </button>
        </div>
      </div>
      <div className={styles.chatContainer}>
        <div className={styles.chatHistory}>
          {chatHistory.map((chat, i) => (
            <div
              key={i}
              className={`${styles.chatMessage} ${
                chat.from === "user" ? styles.userMessage : styles.botMessage
              }`}
            >
              {chat.text}
            </div>
          ))}
        </div>
        <div className={styles.chatInputContainer}>
          <div className={styles.chatInputWrapper}>
            <input
              type="text"
              className={styles.chatInput}
              placeholder="Type your message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              disabled={isSending}
            />
            <button
              className={styles.sendButton}
              onClick={handleSendMessage}
              disabled={isSending}
            >
              <FiSend />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
