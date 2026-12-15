import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (error) {
      setErrorMsg(error.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/40 to-indigo-50/50 p-4">
      <div className="w-full max-w-md bg-white/90 backdrop-blur-xl p-8 sm:p-10 rounded-3xl shadow-xl border border-gray-200/80 text-center">
        
        {/* Brand Logo */}
        <div className="flex justify-center items-center gap-2.5 mb-3">
          <div className="p-2.5 bg-blue-50 rounded-2xl border border-blue-100 shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="var(--color-primary, #2563eb)" stroke="none">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 14H7v-2h10v2zm0-4H7v-2h10v2zm0-4H7V7h10v2z"/>
            </svg>
          </div>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-2">
          NXT <span className="text-[var(--color-primary,#2563eb)]">Notes</span>
        </h1>
        <p className="text-sm text-gray-500 font-medium mb-8 leading-relaxed">
          Capture ideas, organize checklists, and sync seamlessly across all your devices.
        </p>

        {/* Feature Highlights */}
        <div className="bg-gray-50/80 border border-gray-100 rounded-2xl p-4 mb-8 text-left space-y-2.5">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-700">
            <svg className="text-blue-600 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <span>Real-time Cloud Sync & Auto-Save</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-700">
            <svg className="text-blue-600 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <span>Custom Gradients, Themes & 20+ Fonts</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-semibold text-gray-700">
            <svg className="text-blue-600 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <span>Version History, Checklists & Smart Labels</span>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
            {errorMsg}
          </div>
        )}

        {/* Google Sign-In Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-3 bg-gray-900 text-white font-bold py-3.5 px-5 rounded-xl hover:bg-gray-800 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 cursor-pointer active:scale-[0.99]"
        >
          <svg width="20" height="20" viewBox="0 0 48 48" className="bg-white rounded-full p-0.5">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          {isLoading ? 'Connecting to Google...' : 'Continue with Google'}
        </button>

        <p className="text-[11px] text-gray-400 font-medium mt-6">
          Secured by Google OAuth & Supabase Row Level Security
        </p>
      </div>
    </div>
  );
}