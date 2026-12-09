import { useEffect, useState } from 'react';
import { getEventById } from '../api/event-service';
import { errorMessage } from '../api/client';
import type { CampusEvent } from '../types/campus-event';
export function useEvent(id: string | undefined) { const [state, setState] = useState<{
    id?: string;
    event: CampusEvent | null;
    error: string;
}>({ event: null, error: '' }); useEffect(() => { let active = true; getEventById(id ?? '').then(event => { if (active)
    setState({ id, event, error: '' }); }).catch(e => { if (active)
    setState({ id, event: null, error: errorMessage(e) }); }); return () => { active = false; }; }, [id]); return { ...state, loading: state.id !== id }; }
