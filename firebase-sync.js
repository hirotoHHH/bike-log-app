import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAfs1s7UgKY0qXQWSa_LsUl_ItP03evNx4",
  authDomain: "moto-log-app.firebaseapp.com",
  projectId: "moto-log-app",
  storageBucket: "moto-log-app.firebasestorage.app",
  messagingSenderId: "743036868168",
  appId: "1:743036868168:web:e3c5e27b35679a1368ea7d"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

let currentUser = null;
let unsubscribeSnapshot = null;
const uploadedPhotoIds = new Set();

const pillEl = document.getElementById('headerSyncPill');
const loggedOutBox = document.getElementById('authLoggedOutBox');
const loggedInBox = document.getElementById('authLoggedInBox');
const avatarEl = document.getElementById('cloudUserAvatar');
const nameEl = document.getElementById('cloudUserName');
const emailEl = document.getElementById('cloudUserEmail');
const statusEl = document.getElementById('cloudSyncStatus');
const errorEl = document.getElementById('cloudErrorMsg');

function showCloudError(msg) {
  if (!errorEl) return;
  errorEl.textContent = msg;
  errorEl.style.display = 'block';
}

function clearCloudError() {
  if (!errorEl) return;
  errorEl.textContent = '';
  errorEl.style.display = 'none';
}

function setSyncStatus(text, isSynced = true) {
  if (statusEl) statusEl.textContent = text;
  if (pillEl) {
    pillEl.textContent = isSynced ? '同期中' : '接続中...';
    pillEl.classList.toggle('synced', isSynced);
  }
}

async function uploadSinglePhoto(photoId, dataUrl) {
  if (!currentUser || !photoId || !dataUrl) return;
  try {
    await setDoc(doc(db, 'users', currentUser.uid, 'photos', photoId), {
      dataUrl,
      updatedAt: serverTimestamp()
    });
    uploadedPhotoIds.add(photoId);
  } catch (err) {
    console.error('Photo upload error:', err);
  }
}

async function syncReferencedLocalPhotos(localData, forceAll = false) {
  if (!currentUser || !window.motoPhotoStore) return;
  const ids = new Set();
  const collect = (arr) => (arr || []).forEach(item => {
    if (item.photoId) ids.add(item.photoId);
    if (Array.isArray(item.photoIds)) item.photoIds.forEach(pid => pid && ids.add(pid));
  });
  collect(localData.garages);
  collect(localData.logs);
  collect(localData.albums);

  for (const id of ids) {
    if (!forceAll && uploadedPhotoIds.has(id)) continue;
    const dataUrl = await window.motoPhotoStore.getLocal(id);
    if (dataUrl) await uploadSinglePhoto(id, dataUrl);
  }
}

async function pushToCloud(forcePhotos = false) {
  if (!currentUser) return;
  clearCloudError();
  try {
    setSyncStatus('クラウドへ保存中...', false);
    const localData = window.getLocalAppData();
    await syncReferencedLocalPhotos(localData, forcePhotos);
    await setDoc(doc(db, 'users', currentUser.uid), {
      garages: localData.garages,
      logs: localData.logs,
      albums: localData.albums,
      wishlist: localData.wishlist,
      customLearnedBikes: localData.customLearnedBikes,
      theme: localData.theme,
      updatedAt: serverTimestamp()
    });
    setSyncStatus('クラウド同期完了', true);
  } catch (err) {
    console.error('Firestore write error:', err);
    if (err.code === 'permission-denied') {
      showCloudError('保存権限エラー：Firebase Console の Firestore「ルール」が公開されているか確認してください。');
    } else {
      showCloudError('同期エラー: ' + (err.message || err.code));
    }
  }
}

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  uploadedPhotoIds.clear();
  clearCloudError();

  if (unsubscribeSnapshot) {
    unsubscribeSnapshot();
    unsubscribeSnapshot = null;
  }

  if (user) {
    if (loggedOutBox) loggedOutBox.style.display = 'none';
    if (loggedInBox) loggedInBox.style.display = 'block';
    if (nameEl) nameEl.textContent = user.displayName || 'Googleユーザー';
    if (emailEl) emailEl.textContent = user.email || '';
    if (avatarEl) {
      if (user.photoURL) {
        avatarEl.src = user.photoURL;
        avatarEl.style.display = 'block';
      } else {
        avatarEl.style.display = 'none';
      }
    }

    setSyncStatus('クラウドに接続中...', false);
    unsubscribeSnapshot = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (!snap.exists()) {
          pushToCloud(true);
        } else {
          if (!snap.metadata.hasPendingWrites) window.applyCloudData(snap.data());
          setSyncStatus('クラウドとリアルタイム同期中', true);
        }
      },
      (err) => {
        console.error('Firestore snapshot error:', err);
        if (err.code === 'permission-denied') {
          showCloudError('読み込み権限エラー：Firestore の「ルール」タブにルールを貼り付けて「公開」してください。');
        } else {
          showCloudError('同期接続エラー: ' + (err.message || err.code));
        }
      }
    );
  } else {
    if (loggedOutBox) loggedOutBox.style.display = 'block';
    if (loggedInBox) loggedInBox.style.display = 'none';
    if (pillEl) {
      pillEl.textContent = '未ログイン';
      pillEl.classList.remove('synced');
    }
  }
});

window.motoSync = {
  async login() {
    clearCloudError();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      if (err.code === 'auth/unauthorized-domain') {
        showCloudError('承認済みドメインエラー：Firebase の Authentication → Settings → 承認済みドメイン に hirotohhh.github.io を追加してください。');
      } else if (err.code === 'auth/popup-blocked') {
        showCloudError('ポップアップがブロックされました。ブラウザの設定でポップアップを許可して再試行してください。');
      } else if (err.code !== 'auth/popup-closed-by-user') {
        showCloudError('ログインエラー: ' + (err.message || err.code));
      }
    }
  },
  async logout() {
    clearCloudError();
    if (confirm('ログアウトしますか？（クラウド上のデータは消えません）')) {
      await signOut(auth);
    }
  },
  push: () => pushToCloud(false),
  async forcePush() {
    if (confirm('現在この端末に表示されているデータ・写真でクラウドを上書きしますか？')) {
      await pushToCloud(true);
    }
  },
  uploadPhoto: uploadSinglePhoto,
  async fetchPhoto(photoId) {
    if (!currentUser || !photoId) return null;
    try {
      const snap = await getDoc(doc(db, 'users', currentUser.uid, 'photos', photoId));
      if (snap.exists()) {
        uploadedPhotoIds.add(photoId);
        return snap.data().dataUrl || null;
      }
    } catch (err) {}
    return null;
  },
  async deletePhoto(photoId) {
    if (!currentUser || !photoId) return;
    uploadedPhotoIds.delete(photoId);
    try {
      await deleteDoc(doc(db, 'users', currentUser.uid, 'photos', photoId));
    } catch (err) {}
  }
};
