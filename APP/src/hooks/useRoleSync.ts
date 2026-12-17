import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/appStore';
import { staffCollection, signOut, type StaffDocument } from '../lib/firebase';
import { subscribeRoles } from '../lib/rolesStore';

/**
 * Hook to sync user role, active status, and RBAC roles from Firestore in real-time.
 * When admin changes a staff member's role or suspends them, it applies immediately.
 */
export function useRoleSync() {
    const { currentUser, setCurrentUser, logout, isAuthenticated } = useAppStore();
    const currentUserRef = useRef(currentUser);

    useEffect(() => {
        currentUserRef.current = currentUser;
    }, [currentUser]);

    useEffect(() => {
        if (!isAuthenticated || !currentUser?.id) {
            return;
        }

        console.log('[ROLE_SYNC] Setting up listener for staff ID:', currentUser.id);

        const unsubRoles = subscribeRoles(() => {});

        const unsubscribe = staffCollection.onSnapshot(currentUser.id, (staffDoc: StaffDocument | null) => {
            if (!staffDoc) {
                console.log('[ROLE_SYNC] Staff document not found');
                return;
            }

            if (staffDoc.isActive === false || staffDoc.isDeleted === true) {
                console.warn('[ROLE_SYNC] Account deactivated/deleted — forcing sign out');
                signOut().catch(() => {});
                logout();
                return;
            }

            const cur = currentUserRef.current;
            if (staffDoc.role && cur && (staffDoc.role !== cur.role || staffDoc.name !== cur.name)) {
                console.log('[ROLE_SYNC] Role changed from', cur.role, 'to', staffDoc.role);

                setCurrentUser({
                    ...cur,
                    role: staffDoc.role,
                    name: staffDoc.name || cur.name,
                    isActive: staffDoc.isActive ?? cur.isActive,
                    updatedAt: new Date(),
                });
            }
        });

        return () => {
            console.log('[ROLE_SYNC] Cleaning up listener');
            unsubscribe();
            unsubRoles();
        };
    }, [currentUser?.id, isAuthenticated, setCurrentUser, logout]);
}
