import client from './client';

export const getFlips = () => client.get('/flips').then((r) => r.data);

export const createFlip = (data) => client.post('/flips', data).then((r) => r.data);

export const updateFlip = (id, data) => client.put(`/flips/${id}`, data).then((r) => r.data);

export const deleteFlip = (id) => client.delete(`/flips/${id}`).then((r) => r.data);
