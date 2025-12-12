import AsyncStorage from '@react-native-async-storage/async-storage';
import { Event } from '../types';

const STORAGE_KEY = '@calendario_eventos';

export const storageService = {
  async getEvents(): Promise<Event[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error:', error);
      return [];
    }
  },

  async saveEvents(events: Event[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch (error) {
      console.error('Error:', error);
    }
  },

  async addEvent(event: Event): Promise<void> {
    const events = await this.getEvents();
    events.push(event);
    await this.saveEvents(events);
  },

  async updateEvent(eventId: string, updatedEvent: Event): Promise<void> {
    const events = await this.getEvents();
    const index = events.findIndex(e => e.id === eventId);
    if (index !== -1) {
      events[index] = updatedEvent;
      await this.saveEvents(events);
    }
  },

  async deleteEvent(eventId: string): Promise<void> {
    const events = await this.getEvents();
    const filtered = events.filter(e => e.id !== eventId);
    await this.saveEvents(filtered);
  }
};
