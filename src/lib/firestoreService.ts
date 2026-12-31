import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { SAMPLE_COMPANIES } from './sampleCompanies';
import type {
  BranchCode,
  Company,
  CompanyInput,
  PredictionInput,
  PredictionRecord,
  UserProfile,
} from './types';
import { slugifyCompanyId } from './validation';

function timestampToMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val) {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

export async function checkIsAdmin(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    // Non-admins or missing admin doc simply resolve to false
    return false;
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(
  uid: string,
  email: string,
  data: { name: string; college: string; branch: BranchCode; graduationYear: number },
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const payload = {
    uid,
    email: email.trim().slice(0, 254),
    name: data.name.trim().slice(0, 100),
    college: data.college.trim().slice(0, 160),
    branch: data.branch,
    graduationYear: data.graduationYear,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid), payload);
    return {
      uid,
      email: payload.email,
      name: payload.name,
      college: payload.college,
      branch: payload.branch,
      graduationYear: payload.graduationYear,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfileDetails(
  uid: string,
  data: { name: string; college: string; branch: BranchCode; graduationYear: number },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: data.name.trim().slice(0, 100),
      college: data.college.trim().slice(0, 160),
      branch: data.branch,
      graduationYear: data.graduationYear,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveUserPredictionInputs(uid: string, inputs: PredictionInput): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      savedInputs: inputs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function savePredictionRecord(
  uid: string,
  record: {
    inputs: PredictionInput;
    probability: number;
    isDemo: boolean;
    eligibleCount: number;
    almostThereCount: number;
    topFactor?: string;
  },
): Promise<string> {
  const id = `pred-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/predictions/${id}`;
  const payload: Record<string, unknown> = {
    userId: uid,
    inputs: record.inputs,
    probability: Math.max(5, Math.min(95, Math.round(record.probability))),
    isDemo: record.isDemo,
    eligibleCount: Math.max(0, Math.min(500, record.eligibleCount)),
    almostThereCount: Math.max(0, Math.min(500, record.almostThereCount)),
    createdAt: serverTimestamp(),
  };
  if (record.topFactor) {
    payload.topFactor = record.topFactor.slice(0, 120);
  }
  try {
    await setDoc(doc(db, 'users', uid, 'predictions', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPredictionHistory(uid: string): Promise<PredictionRecord[]> {
  const path = `users/${uid}/predictions`;
  try {
    // Explicit where('userId', '==', uid) satisfies Firestore security rules query enforcer
    const q = query(
      collection(db, 'users', uid, 'predictions'),
      where('userId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    const records: PredictionRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId),
        inputs: data.inputs as PredictionInput,
        probability: Number(data.probability),
        isDemo: Boolean(data.isDemo),
        eligibleCount: Number(data.eligibleCount ?? 0),
        almostThereCount: Number(data.almostThereCount ?? 0),
        topFactor: typeof data.topFactor === 'string' ? data.topFactor : undefined,
        createdAtMs: timestampToMs(data.createdAt),
      };
    });
    records.sort((a, b) => a.createdAtMs - b.createdAtMs);
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteAllUserData(uid: string): Promise<void> {
  const predsPath = `users/${uid}/predictions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'predictions'),
      where('userId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, predsPath);
  }

  const userPath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export async function fetchCompanies(): Promise<Company[]> {
  const path = 'companies';
  try {
    const q = query(collection(db, 'companies'), limit(150));
    const snap = await getDocs(q);
    const list: Company[] = snap.docs.map((d) => {
      const data = d.data() as Omit<Company, 'id'>;
      return {
        id: d.id,
        ...data,
      };
    });
    list.sort((a, b) => b.packageLpa - a.packageLpa || a.name.localeCompare(b.name));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCompany(data: CompanyInput, customId?: string): Promise<string> {
  const id = customId ?? `${slugifyCompanyId(data.name, data.role)}-${Date.now().toString(36)}`;
  const path = `companies/${id}`;
  try {
    await setDoc(doc(db, 'companies', id), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCompany(id: string, data: CompanyInput): Promise<void> {
  const path = `companies/${id}`;
  try {
    await updateDoc(doc(db, 'companies', id), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCompany(id: string): Promise<void> {
  const path = `companies/${id}`;
  try {
    await deleteDoc(doc(db, 'companies', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleCompanies(): Promise<number> {
  const path = 'companies';
  try {
    const batch = writeBatch(db);
    for (const item of SAMPLE_COMPANIES) {
      const ref = doc(db, 'companies', item.id);
      batch.set(ref, {
        ...item.data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return SAMPLE_COMPANIES.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function importCompaniesBatch(items: CompanyInput[]): Promise<number> {
  const path = 'companies';
  try {
    // Firestore batch limit is 500 writes
    const chunkSize = 100;
    let imported = 0;
    for (let i = 0; i < items.length; i += chunkSize) {
      const chunk = items.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const item of chunk) {
        const id = `${slugifyCompanyId(item.name, item.role)}-${Math.random().toString(36).slice(2, 6)}`;
        const ref = doc(db, 'companies', id);
        batch.set(ref, {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        imported++;
      }
      await batch.commit();
    }
    return imported;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
