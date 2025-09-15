import axios from 'axios';
import { env } from '../env.js';

export const agendiBarberApi = axios.create({
  baseURL: env.AGENDI_BARBER_API,
});

export async function sendWebhook(body:{orderId: number, status: boolean}) {
  try {
    const response = await agendiBarberApi.post('/webhook/payment', body);
    return response.data;
  } catch (e) {
    console.error('Error: ', e);
  }  
}