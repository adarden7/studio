
'use client';
    
import {
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  CollectionReference,
  DocumentReference,
  SetOptions,
  Firestore,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import {FirestorePermissionError} from '@/firebase/errors';
import type { RawVideo, AnalyzedVideo, Channel } from '@/lib/types';


/**
 * Initiates a setDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function setDocumentNonBlocking(docRef: DocumentReference, data: any, options: SetOptions) {
  setDoc(docRef, data, options).catch(error => {
    errorEmitter.emit(
      'permission-error',
      new FirestorePermissionError({
        path: docRef.path,
        operation: 'write', // or 'create'/'update' based on options
        requestResourceData: data,
      })
    )
  })
  // Execution continues immediately
}


/**
 * Initiates an addDoc operation for a collection reference.
 * Does NOT await the write operation internally.
 * Returns the Promise for the new doc ref, but typically not awaited by caller.
 */
export function addDocumentNonBlocking(colRef: CollectionReference, data: any) {
  const promise = addDoc(colRef, data)
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: colRef.path,
          operation: 'create',
          requestResourceData: data,
        })
      )
    });
  return promise;
}


/**
 * Initiates an updateDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function updateDocumentNonBlocking(docRef: DocumentReference, data: any) {
  updateDoc(docRef, data)
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'update',
          requestResourceData: data,
        })
      )
    });
}


/**
 * Initiates a deleteDoc operation for a document reference.
 * Does NOT await the write operation internally.
 */
export function deleteDocumentNonBlocking(docRef: DocumentReference) {
  deleteDoc(docRef)
    .catch(error => {
      errorEmitter.emit(
        'permission-error',
        new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        })
      )
    });
}

/**
 * Saves raw channel data to Firestore. Non-blocking.
 */
export function setChannel(firestore: Firestore, channelId: string, data: Channel) {
    const { websiteUrl, ...channelData } = data;
    const channelRef = doc(firestore, 'channels', channelId);
    setDocumentNonBlocking(channelRef, channelData, { merge: true });
}


/**
 * Saves raw video data to Firestore. Non-blocking.
 */
export function setRawVideo(firestore: Firestore, videoId: string, data: RawVideo) {
    const videoRef = doc(firestore, 'raw_videos', videoId);
    setDocumentNonBlocking(videoRef, data, { merge: true });
}

/**
 * Saves analyzed video data to Firestore. Non-blocking.
 */
export function setAnalyzedVideo(firestore: Firestore, videoId: string, data: Omit<AnalyzedVideo, 'id' | 'channel' | 'daysSinceUpload' | 'weekKey' | 'rawVideo' | 'viewCount' | 'commentCount' | 'duration' | 'uploadDate' | 'description' | 'title' | 'channelId'>) {
    const analysisRef = doc(firestore, 'analyzed_videos', videoId);
    setDocumentNonBlocking(analysisRef, data, { merge: true });
}
