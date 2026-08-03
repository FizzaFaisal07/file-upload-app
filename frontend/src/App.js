import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useDropzone } from 'react-dropzone';
import { FiUpload, FiX, FiCheck, FiFile, FiImage, FiDownload } from 'react-icons/fi';
import './App.css';

function App() {
  const [file, setFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const API_URL = 'http://localhost:5000/api/upload';

  const onDrop = (acceptedFiles, rejectedFiles) => {
    if (rejectedFiles && rejectedFiles.length > 0) {
      const errors = rejectedFiles.map(r => r.errors[0].message);
      setError(errors.join(', '));
      return;
    }

    const selectedFile = acceptedFiles[0];
    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'text/plain'];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError('Invalid file type. Please upload an image, PDF, or text file.');
      return;
    }

    if (selectedFile.size > maxSize) {
      setError('File size exceeds 5MB limit.');
      return;
    }

    setFile(selectedFile);
    setError(null);
    setUploadedFile(null);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: 5 * 1024 * 1024,
    accept: {
      'image/*': ['.jpeg', '.png', '.gif', '.webp'],
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt']
    },
    multiple: false
  });

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setIsUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      const response = await axios.post(API_URL, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(percentCompleted);
        },
      });

      if (response.data.success) {
        setUploadedFile(response.data.file);
        setFile(null);
        setUploadProgress(100);
        setTimeout(() => setUploadProgress(0), 2000);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    setError(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getFileIcon = (mimetype) => {
    if (mimetype?.startsWith('image/')) return <FiImage size={40} />;
    return <FiFile size={40} />;
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="app">
      <div className="container">
        <h1>📤 File Upload</h1>
        <p className="subtitle">Drag & drop or click to upload</p>

        {!file && !uploadedFile && (
          <div
            {...getRootProps()}
            className={`dropzone ${isDragActive ? 'active' : ''}`}
          >
            <input {...getInputProps()} />
            <FiUpload className="upload-icon" size={48} />
            <p>Drop your file here, or click to browse</p>
            <p className="file-types">Supports: Images, PDF, TXT (Max 5MB)</p>
          </div>
        )}

        {file && !uploadedFile && (
          <div className="file-preview">
            <div className="file-info">
              {file.type.startsWith('image/') ? (
                <img 
                  src={URL.createObjectURL(file)} 
                  alt="Preview" 
                  className="file-thumbnail"
                />
              ) : (
                <div className="file-icon">
                  <FiFile size={40} />
                </div>
              )}
              <div className="file-details">
                <strong>{file.name}</strong>
                <span>{formatFileSize(file.size)}</span>
                <span className="file-type">{file.type}</span>
              </div>
              <button className="remove-btn" onClick={removeFile}>
                <FiX />
              </button>
            </div>

            <div className="upload-controls">
              {isUploading && (
                <div className="progress-container">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <span className="progress-text">{uploadProgress}%</span>
                </div>
              )}

              <button
                className="upload-btn"
                onClick={handleUpload}
                disabled={isUploading}
              >
                {isUploading ? 'Uploading...' : 'Upload File'}
              </button>
            </div>
          </div>
        )}

        {uploadedFile && (
          <div className="upload-success">
            <div className="success-header">
              <FiCheck className="success-icon" size={32} />
              <h2>Upload Successful!</h2>
            </div>
            
            <div className="uploaded-file-card">
              {uploadedFile.mimetype?.startsWith('image/') ? (
                <img 
                  src={uploadedFile.url} 
                  alt={uploadedFile.originalName}
                  className="uploaded-image"
                />
              ) : (
                <div className="file-preview-icon">
                  {getFileIcon(uploadedFile.mimetype)}
                </div>
              )}
              
              <div className="uploaded-file-info">
                <strong>{uploadedFile.originalName}</strong>
                <span>{formatFileSize(uploadedFile.size)}</span>
                <span className="file-type">{uploadedFile.mimetype}</span>
              </div>
              
              <a 
                href={uploadedFile.url} 
                download={uploadedFile.originalName}
                className="download-btn"
              >
                <FiDownload /> Download
              </a>
            </div>

            <button 
              className="upload-new-btn"
              onClick={() => {
                setUploadedFile(null);
                setFile(null);
              }}
            >
              Upload Another File
            </button>
          </div>
        )}

        {error && (
          <div className="error-message">
            <FiX size={20} />
            {error}
            <button onClick={() => setError(null)} className="error-dismiss">
              <FiX size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;