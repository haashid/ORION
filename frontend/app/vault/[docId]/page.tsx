'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { vaultSearch } from '../../../lib/api';

export default function DocumentPage() {
  const router = useRouter();
  const params = useParams();
  const docId = params.docId as string;
  const [token, setToken] = useState('');
  const [doc, setDoc] = useState<any>(null);

  useEffect(() => {
    const t = localStorage.getItem('orion_token');
    if (!t) {
      router.replace('/login');
      return;
    }
    setToken(t);
  }, [router]);

  useEffect(() => {
    if (token && docId) {
       // Just grab from search for demo
       vaultSearch(docId, token).then(results => {
          if (results.length > 0) setDoc(results[0]);
       });
    }
  }, [token, docId]);

  if (!token) return null;

  return (
    <div style={styles.root}>
      <div style={styles.header}>
        <button style={styles.backBtn} onClick={() => router.back()}>← Back to Vault</button>
        <div style={styles.title}>Document Detail</div>
      </div>
      
      <div style={styles.content}>
         {doc ? (
            <div style={styles.docCard}>
               <h2>{doc.doc_type?.replace(/_/g, ' ') || 'Document'}</h2>
               <div style={styles.meta}>
                  <span>ID: {docId}</span>
                  {doc.well_id && <span>Well: {doc.well_id}</span>}
                  {doc.department && <span>Department: {doc.department}</span>}
               </div>
               <div style={styles.docBody}>
                  {doc.document}
               </div>
            </div>
         ) : (
            <div style={styles.loading}>Loading document...</div>
         )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: { display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--orion-midnight)' },
  header: { padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--orion-border)' },
  backBtn: { background: 'transparent', border: 'none', color: 'var(--orion-text-muted)', fontSize: '13px', cursor: 'pointer' },
  title: { fontSize: '14px', fontWeight: 700, color: 'var(--orion-text-primary)' },
  content: { flex: 1, padding: '40px', overflowY: 'auto' },
  docCard: { maxWidth: '800px', margin: '0 auto', background: 'var(--orion-bg-panel)', padding: '30px', borderRadius: '12px', border: '1px solid var(--orion-border)' },
  meta: { display: 'flex', gap: '12px', color: 'var(--orion-text-secondary)', fontSize: '12px', marginBottom: '20px', fontFamily: 'var(--orion-font-mono)' },
  docBody: { color: 'var(--orion-text-primary)', fontSize: '14px', lineHeight: 1.6, whiteSpace: 'pre-wrap' },
  loading: { textAlign: 'center', color: 'var(--orion-text-muted)', marginTop: '40px' }
};
