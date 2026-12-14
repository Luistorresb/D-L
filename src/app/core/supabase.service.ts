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

  /** Lo guardado en la nube y su marca de versión. */
  async loadState(userId: string): Promise<{ payload: unknown; stamp: string } | null> {
    const { data, error } = await this.client.from('gymduo_state').select('payload, updated_at').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data && { payload: data['payload'], stamp: data['updated_at'] };
  }

  /** Solo la marca: sirve para saber si el otro celular guardó algo, sin bajar todo. */
  async stateStamp(userId: string): Promise<string | null> {
    const { data, error } = await this.client.from('gymduo_state').select('updated_at').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data?.['updated_at'] ?? null;
  }

  /** Guarda solo si nadie cambió la nube desde `seen`. Devuelve la marca nueva, o null si hay que volver a leer. */
  async saveState(userId: string, payload: AppState, seen: string | null): Promise<string | null> {
    const row = { payload, updated_at: new Date().toISOString() }, table = this.client.from('gymduo_state');
    const { data, error } = seen
      ? await table.update(row).eq('user_id', userId).eq('updated_at', seen).select('updated_at')
      : await table.upsert({ user_id: userId, ...row }).select('updated_at');
    if (error) throw error;
    return data?.[0]?.['updated_at'] ?? null;
  }
}
