/**
 * Example usage of useFiles hooks
 * 
 * This file demonstrates how to use the file hooks in React components.
 * Delete this file after reviewing the examples.
 */

import React from 'react';
import { useFiles, useFile, useCreateFile, useDeleteFile } from './useFiles';
import type { FileInsert } from '../types/database';

/**
 * Example 1: List files for a user
 */
export function FileListExample({ userId }: { userId: string }) {
  const { data: files, isLoading, error } = useFiles(userId, 0, 50);

  if (isLoading) {
    return <div>Loading files...</div>;
  }

  if (error) {
    return <div>Error loading files: {error.message}</div>;
  }

  if (!files || files.length === 0) {
    return <div>No files found</div>;
  }

  return (
    <ul>
      {files.map((file) => (
        <li key={file.id}>
          {file.name} - {(file.size / 1024).toFixed(2)} KB
        </li>
      ))}
    </ul>
  );
}

/**
 * Example 2: View a single file with automatic access tracking
 */
export function FileDetailsExample({ fileId }: { fileId: string }) {
  const { data: file, isLoading, error } = useFile(fileId);

  if (isLoading) {
    return <div>Loading file details...</div>;
  }

  if (error) {
    return <div>Error loading file: {error.message}</div>;
  }

  if (!file) {
    return <div>File not found</div>;
  }

  return (
    <div>
      <h2>{file.name}</h2>
      <p>Size: {(file.size / 1024).toFixed(2)} KB</p>
      <p>Type: {file.mime_type}</p>
      <p>Uploaded: {new Date(file.upload_date).toLocaleDateString()}</p>
      <p>Access count: {file.access_count}</p>
    </div>
  );
}

/**
 * Example 3: Upload a file with optimistic updates
 */
export function FileUploadExample({ userId }: { userId: string }) {
  const createFileMutation = useCreateFile();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileData: FileInsert = {
      name: file.name,
      size: file.size,
      mime_type: file.type,
      owner_id: userId,
      storage_path: `${userId}/${Date.now()}/${file.name}`,
    };

    try {
      // This will optimistically update the UI before the server responds
      const newFile = await createFileMutation.mutateAsync(fileData);
      console.log('File uploaded successfully:', newFile);
      alert('File uploaded successfully!');
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Failed to upload file');
    }
  };

  return (
    <div>
      <input
        type="file"
        onChange={handleFileUpload}
        disabled={createFileMutation.isPending}
      />
      {createFileMutation.isPending && <p>Uploading...</p>}
      {createFileMutation.isError && (
        <p>Error: {createFileMutation.error.message}</p>
      )}
    </div>
  );
}

/**
 * Example 4: Delete a file with optimistic updates
 */
export function FileDeleteExample({ fileId }: { fileId: string }) {
  const deleteFileMutation = useDeleteFile();

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this file?')) {
      return;
    }

    try {
      // This will optimistically remove the file from the UI before the server responds
      await deleteFileMutation.mutateAsync(fileId);
      alert('File deleted successfully!');
    } catch (error) {
      console.error('Delete failed:', error);
      alert('Failed to delete file');
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={deleteFileMutation.isPending}
    >
      {deleteFileMutation.isPending ? 'Deleting...' : 'Delete File'}
    </button>
  );
}

/**
 * Example 5: Complete file management component
 */
export function FileManagerExample({ userId }: { userId: string }) {
  const { data: files, isLoading, error } = useFiles(userId);
  const deleteFileMutation = useDeleteFile();

  const handleDelete = async (fileId: string) => {
    if (!confirm('Are you sure?')) return;
    
    try {
      await deleteFileMutation.mutateAsync(fileId);
    } catch (error) {
      alert('Failed to delete file');
    }
  };

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <h2>My Files</h2>
      {files && files.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Size</th>
              <th>Uploaded</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {files.map((file) => (
              <tr key={file.id}>
                <td>{file.name}</td>
                <td>{(file.size / 1024).toFixed(2)} KB</td>
                <td>{new Date(file.upload_date).toLocaleDateString()}</td>
                <td>
                  <button
                    onClick={() => handleDelete(file.id)}
                    disabled={deleteFileMutation.isPending}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No files yet</p>
      )}
    </div>
  );
}
