'use client';

import { dismissToast, useToast } from '@/lib/toast';

export function ToastViewport() {
    const toast = useToast();

    return (
        <div
            role="status"
            className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 pb-[env(safe-area-inset-bottom)] max-sm:bottom-[calc(3rem+1px+1rem)]"
        >
            {toast && (
                <div
                    key={toast.id}
                    className="pointer-events-auto flex min-h-11 animate-toast-in items-center gap-4 rounded-full bg-toast-background py-2 ps-5 pe-2 text-[14px] leading-5 font-medium text-toast-foreground shadow-raised"
                >
                    {toast.message}
                    {toast.action ? (
                        <button
                            type="button"
                            onClick={() => {
                                toast.action?.run();
                                dismissToast();
                            }}
                            className="rounded-full px-3 py-1.5 underline underline-offset-2"
                        >
                            {toast.action.label}
                        </button>
                    ) : (
                        <span className="w-3" />
                    )}
                </div>
            )}
        </div>
    );
}
