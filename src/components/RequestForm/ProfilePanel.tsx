import React, { useRef, useState } from 'react';
import { Camera, Check, Cloud, LogOut, Pencil, User } from 'lucide-react';
import { firebaseProjectId } from '../../lib/firebase';
import { UserProfile } from '../../types/wms';

interface ProfilePanelProps {
  profile: UserProfile;
  authEmail: string | null;
  isSignedIn: boolean;
  isAdmin: boolean;
  firebaseConnected: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (next: { hrmid: string; fullName: string; department: string }) => Promise<void>;
  onUploadAvatar: (file: File) => Promise<void>;
}

export function ProfilePanel({
  profile,
  authEmail,
  isSignedIn,
  isAdmin,
  firebaseConnected,
  onSignIn,
  onSignOut,
  onSaveProfile,
  onUploadAvatar,
}: ProfilePanelProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    hrmid: profile.hrmid,
    fullName: profile.fullName,
    department: profile.department,
  });
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleOpenEdit = () => {
    setDraft({
      hrmid: profile.hrmid,
      fullName: profile.fullName,
      department: profile.department,
    });
    setEditing(true);
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      await onSaveProfile(draft);
      setEditing(false);
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      await onUploadAvatar(file);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg shadow-xs flex flex-col flex-1 min-w-0">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 tracking-tight">Profile</h2>
        {!editing ? (
          <button
            type="button"
            onClick={handleOpenEdit}
            className="text-xs font-medium text-[#0097a7] hover:text-[#00838f] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Pencil className="w-3 h-3" />
            Edit
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleSave}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            Save
          </button>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        {/* Avatar Frame */}
        <div className="relative mx-auto w-28 h-28 rounded-md bg-sky-100 border border-slate-200 overflow-hidden flex items-center justify-center group">
          {profile.photoDataUrl ? (
            <img
              src={profile.photoDataUrl}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-sky-700">
              <User className="w-12 h-12" />
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleAvatarChange}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="absolute inset-x-0 bottom-0 py-1 bg-slate-900/70 text-white text-[10px] font-medium flex items-center justify-center gap-1 opacity-90 hover:opacity-100 transition-opacity"
            title="Upload profile photo"
          >
            <Camera className="w-3 h-3" />
            Photo
          </button>
        </div>

        {/* Fields */}
        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">HRMID</label>
            <input
              type="text"
              readOnly={!editing}
              value={editing ? draft.hrmid : profile.hrmid}
              onChange={(e) => setDraft((d) => ({ ...d, hrmid: e.target.value }))}
              className={`w-full h-8 px-2.5 text-xs font-mono border rounded-md ${
                editing
                  ? 'bg-white border-[#0097a7] focus:outline-none focus:ring-2 focus:ring-[#0097a7]/20'
                  : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Full Name</label>
            <input
              type="text"
              readOnly={!editing}
              value={editing ? draft.fullName : profile.fullName}
              onChange={(e) => setDraft((d) => ({ ...d, fullName: e.target.value }))}
              className={`w-full h-8 px-2.5 text-xs border rounded-md ${
                editing
                  ? 'bg-white border-[#0097a7] focus:outline-none focus:ring-2 focus:ring-[#0097a7]/20'
                  : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Dept</label>
            <input
              type="text"
              readOnly={!editing}
              value={editing ? draft.department : profile.department}
              onChange={(e) => setDraft((d) => ({ ...d, department: e.target.value }))}
              className={`w-full h-8 px-2.5 text-xs border rounded-md ${
                editing
                  ? 'bg-white border-[#0097a7] focus:outline-none focus:ring-2 focus:ring-[#0097a7]/20'
                  : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            />
          </div>
        </div>

        {/* Automatic Firebase Connection Status */}
        <div className="mt-auto pt-3 border-t border-slate-100 space-y-1.5">
          <div className="flex items-center justify-between gap-1 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 truncate">
              <Cloud className="w-3.5 h-3.5 text-[#0097a7] shrink-0" />
              {firebaseConnected ? `Auto-synced · ${firebaseProjectId}` : 'Connecting...'}
            </span>
            {isSignedIn && (
              <span className="font-mono text-[10px] text-slate-500">
                {isAdmin ? 'Admin' : 'Staff'}
              </span>
            )}
          </div>
          {isSignedIn && authEmail && (
            <p className="text-[10px] text-slate-500 truncate" title={authEmail}>
              {authEmail}
            </p>
          )}
          {isSignedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              className="w-full h-9 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          ) : (
            <div className="space-y-1.5 pt-1">
              <button
                type="button"
                onClick={onSignIn}
                className="w-full h-8 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#0097a7] hover:bg-[#00838f] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Sign in with Google
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full h-8 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out to Sign-In Page
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
