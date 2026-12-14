import { Injectable } from '@angular/core';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { AppState } from './models';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private readonly client: SupabaseClient = createClient(environment.supabaseUrl, environment.supabasePublishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  async signIn(email: string, password: string) {
    return this.client.auth.signInWithPassword({ email, password });
  }

  async signUp(email: string, password: string) {
    return this.client.auth.signUp({ email, password });
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) throw error;
  }

  async currentUser(): Promise<User | null> {
    const { data, error } = await this.client.auth.getSession();
    if (error) throw error;
    return data.session?.user ?? null;
  }

  async loadState(userId: string): Promise<unknown> {
    const { data, error } = await this.client.from('gymduo_state').select('payload').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data?.payload ?? null;
  }

  async saveState(userId: string, payload: AppState): Promise<void> {
    const { error } = await this.client.from('gymduo_state').upsert({ user_id: userId, payload, updated_at: new Date().toISOString() });
    if (error) throw error;
  }
}
