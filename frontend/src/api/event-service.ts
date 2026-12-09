import { client } from './client';
import type { CampusEvent, EventFormData } from '../types/campus-event';
import { inputToApi } from '../utils/format-date';
export interface EventQuery {
    search?: string;
    category?: string;
}
const body = (data: EventFormData) => ({ title: data.title.trim(), category: data.category, date: inputToApi(data.date), time: data.time, location: data.location.trim(), capacity: Number(data.capacity), description: data.description.trim(), ...(data.image ? { image: data.image } : {}) });
export async function getEvents(params: EventQuery = {}) { return (await client.get<CampusEvent[]>('/events', { params })).data; }
export async function getUpcomingEvents() { return (await client.get<CampusEvent[]>('/events/upcoming')).data; }
export async function getEventById(id: string) { return (await client.get<CampusEvent>('/events/' + id)).data; }
export async function createEvent(data: EventFormData) { return (await client.post<CampusEvent>('/events', body(data))).data; }
export async function updateEvent(id: string, data: EventFormData) { return (await client.patch<CampusEvent>('/events/' + id, body(data))).data; }
export async function deleteEvent(id: string) { return (await client.delete('/events/' + id)).data; }
