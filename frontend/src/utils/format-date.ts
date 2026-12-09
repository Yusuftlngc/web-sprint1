export function apiToInput(date: string): string { return date.split('-').reverse().join('-'); }
export function inputToApi(date: string): string { return date.split('-').reverse().join('-'); }
export function formatDate(date: string): string { return new Date(apiToInput(date) + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); }
