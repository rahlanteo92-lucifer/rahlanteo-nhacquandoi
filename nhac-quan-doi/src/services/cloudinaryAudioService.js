const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_AUDIO_PRESET;

export function isCloudinaryAudioConfigured() {
  return Boolean(CLOUD_NAME && UPLOAD_PRESET);
}

export function uploadAudioToCloudinary(file, { songId = 'song', onProgress } = {}) {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryAudioConfigured()) {
      reject(
        new Error(
          'Thiếu VITE_CLOUDINARY_CLOUD_NAME hoặc VITE_CLOUDINARY_AUDIO_PRESET trong .env.'
        )
      );
      return;
    }

    if (!file) {
      reject(new Error('Chưa chọn tệp âm thanh.'));
      return;
    }

    const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', 'kho-nhac-quan-doi/audio');
    formData.append('context', `song_id=${songId}`);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
          resolve({
            url: data.secure_url,
            publicId: data.public_id,
            duration: data.duration,
          });
        } else {
          reject(
            new Error(data?.error?.message || `Upload Cloudinary thất bại (${xhr.status}).`)
          );
        }
      } catch {
        reject(new Error('Không đọc được phản hồi từ Cloudinary.'));
      }
    };

    xhr.onerror = () => reject(new Error('Lỗi mạng khi tải âm thanh lên Cloudinary.'));
    xhr.send(formData);
  });
}