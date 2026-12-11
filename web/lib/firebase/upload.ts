import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "@/lib/firebase/storage";
import { getAuth } from "firebase/auth";
import { getFirebaseApp } from "@/lib/firebase/client";
import { extensionFor, prepareImage, type ImagePresetName } from "@/lib/images/prepare-image";

/** Görseli tarayıcıda küçültüp (lib/images/prepare-image.ts) benzersiz adla yükler. */
async function uploadPrepared(pathWithoutExt: string, file: File, preset: ImagePresetName): Promise<string> {
  const blob = await prepareImage(file, preset);
  const storageRef = ref(storage, `${pathWithoutExt}.${extensionFor(blob.type, file.name)}`);
  const snapshot = await uploadBytes(storageRef, blob, {
    contentType: blob.type || "image/jpeg",
    cacheControl: "public, max-age=31536000, immutable",
  });
  return getDownloadURL(snapshot.ref);
}

function uniqueSuffix(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * İşletme görseli (logo, kapak, galeri).
 * Her yükleme BENZERSİZ ada gider: eskiden logo/kapak sabit "logo.jpg"ye yazılıyordu ve onay beklerken
 * yayındaki görselin dosyası da değişiyordu (moderasyon atlanıyordu). Ayrıca tarayıcıda küçültülür:
 * logo 512 kare, kapak en uzun kenar 1920, galeri 1600 (webp, olmazsa jpeg; şeffaf logoda png).
 */
export async function uploadBusinessImage(
  businessId: string,
  type: "logo" | "cover" | "gallery",
  file: File
): Promise<string> {
  return uploadPrepared(`businesses/${businessId}/public/${type}_${uniqueSuffix()}`, file, type);
}

/** Çalışan fotoğrafı: en uzun kenar 512 (kırpılmaz). */
export async function uploadStaffImage(
  businessId: string,
  staffId: string,
  file: File
): Promise<string> {
  return uploadPrepared(`businesses/${businessId}/public/staff/${staffId}_${Date.now()}`, file, "avatar");
}

/**
 * Hizmet görseli: tarayıcıda ortadan kare kırpılır, en fazla 600x600'e küçültülür,
 * webp (desteklenmiyorsa jpeg) olarak yüklenir. Herkese açık indirme adresini döndürür.
 */
export async function uploadServiceImage(
  businessId: string,
  file: File
): Promise<string> {
  return uploadPrepared(`businesses/${businessId}/public/services/${uniqueSuffix()}`, file, "service");
}

/**
 * Upload a review image (customer review photo).
 */
export async function uploadReviewImage(
  businessId: string,
  file: File
): Promise<string> {
  const user = getAuth(getFirebaseApp()).currentUser;
  if (!user) throw new Error("Yorum fotoğrafı yüklemek için giriş yapmalısınız."); // i18n-ignore — arayüzde gösterilmez
  // En uzun kenar 1600, webp. Not: yorum yolu GIF kabul etmez (storage.rules), GIF orada reddedilir.
  return uploadPrepared(`businesses/${businessId}/public/reviews/${user.uid}/review_${uniqueSuffix()}`, file, "review");
}

/**
 * Delete a file from Firebase Storage by its download URL.
 */
export async function deleteStorageFile(downloadUrl: string): Promise<void> {
  try {
    const storageRef = ref(storage, downloadUrl);
    await deleteObject(storageRef);
  } catch {
    // File may not exist, ignore
  }
}
