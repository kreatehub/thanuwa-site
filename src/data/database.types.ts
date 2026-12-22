export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: { Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      change_scores: {
        Row: {
          changes: number;
          day: string;
          id: number;
          pair: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          changes: number;
          day: string;
          id?: never;
          pair: string;
          user_id?: string;
        };
        Update: {
          changes?: number;
          day?: string;
          id?: never;
          pair?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'change_scores_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'change_scores_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      cities: {
        Row: {
          id: string;
          sort: number;
        };
        ComputedFields: never;
        Insert: {
          id: string;
          sort: number;
        };
        Update: {
          id?: string;
          sort?: number;
        };
        Relationships: [];
      };
      classes: {
        Row: {
          about: string | null;
          city: string;
          contact: string;
          created_at: string;
          fee_lkr: number | null;
          id: string;
          level: Database['public']['Enums']['class_level'];
          mode: Database['public']['Enums']['class_mode'];
          moderation_note: string | null;
          name: string;
          owner_id: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database['public']['Enums']['content_status'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          about?: string | null;
          city: string;
          contact: string;
          created_at?: string;
          fee_lkr?: number | null;
          id?: string;
          level: Database['public']['Enums']['class_level'];
          mode: Database['public']['Enums']['class_mode'];
          moderation_note?: string | null;
          name: string;
          owner_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database['public']['Enums']['content_status'];
          updated_at?: string;
        };
        Update: {
          about?: string | null;
          city?: string;
          contact?: string;
          created_at?: string;
          fee_lkr?: number | null;
          id?: string;
          level?: Database['public']['Enums']['class_level'];
          mode?: Database['public']['Enums']['class_mode'];
          moderation_note?: string | null;
          name?: string;
          owner_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database['public']['Enums']['content_status'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'classes_city_fkey';
            columns: ['city'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'classes_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'classes_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'classes_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'classes_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      contact_messages: {
        Row: {
          body: string;
          created_at: string;
          email: string;
          handled: boolean;
          id: string;
          name: string;
          topic: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          email: string;
          handled?: boolean;
          id?: string;
          name: string;
          topic: string;
          user_id?: string | null;
        };
        Update: {
          body?: string;
          created_at?: string;
          email?: string;
          handled?: boolean;
          id?: string;
          name?: string;
          topic?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      favourites: {
        Row: {
          created_at: string;
          song_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          song_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          song_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'favourites_song_id_fkey';
            columns: ['song_id'];
            isOneToOne: false;
            referencedRelation: 'songs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'favourites_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'favourites_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      lesson_completions: {
        Row: {
          completed_at: string;
          lesson_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string;
          lesson_id: string;
          user_id?: string;
        };
        Update: {
          completed_at?: string;
          lesson_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'lesson_completions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lesson_completions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      moderation_log: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          id: number;
          note: string | null;
          target_id: string | null;
          target_type: Database['public']['Enums']['report_target'] | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          id?: never;
          note?: string | null;
          target_id?: string | null;
          target_type?: Database['public']['Enums']['report_target'] | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          id?: never;
          note?: string | null;
          target_id?: string | null;
          target_type?: Database['public']['Enums']['report_target'] | null;
        };
        Relationships: [
          {
            foreignKeyName: 'moderation_log_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'moderation_log_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      practice_days: {
        Row: {
          day: string;
          minutes: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          day: string;
          minutes: number;
          user_id?: string;
        };
        Update: {
          day?: string;
          minutes?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'practice_days_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'practice_days_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          city: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          is_banned: boolean;
          role: Database['public']['Enums']['user_role'];
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          city?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          is_banned?: boolean;
          role?: Database['public']['Enums']['user_role'];
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          city?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          is_banned?: boolean;
          role?: Database['public']['Enums']['user_role'];
        };
        Relationships: [];
      };
      reports: {
        Row: {
          created_at: string;
          details: string | null;
          id: string;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id: string;
          status: Database['public']['Enums']['report_status'];
          target_id: string;
          target_type: Database['public']['Enums']['report_target'];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string | null;
          id?: string;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id?: string;
          status?: Database['public']['Enums']['report_status'];
          target_id: string;
          target_type: Database['public']['Enums']['report_target'];
        };
        Update: {
          created_at?: string;
          details?: string | null;
          id?: string;
          reason?: Database['public']['Enums']['report_reason'];
          reporter_id?: string;
          status?: Database['public']['Enums']['report_status'];
          target_id?: string;
          target_type?: Database['public']['Enums']['report_target'];
        };
        Relationships: [
          {
            foreignKeyName: 'reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      request_votes: {
        Row: {
          created_at: string;
          request_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          request_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          request_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'request_votes_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: false;
            referencedRelation: 'song_requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'request_votes_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'request_votes_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      song_likes: {
        Row: {
          created_at: string;
          song_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          song_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          song_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'song_likes_song_id_fkey';
            columns: ['song_id'];
            isOneToOne: false;
            referencedRelation: 'songs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'song_likes_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'song_likes_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      song_requests: {
        Row: {
          created_at: string;
          created_by: string | null;
          featured_label: string | null;
          fulfilled_song_id: string | null;
          id: string;
          status: Database['public']['Enums']['request_status'];
          title: string;
          vote_count: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          featured_label?: string | null;
          fulfilled_song_id?: string | null;
          id?: string;
          status?: Database['public']['Enums']['request_status'];
          title: string;
          vote_count?: number;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          featured_label?: string | null;
          fulfilled_song_id?: string | null;
          id?: string;
          status?: Database['public']['Enums']['request_status'];
          title?: string;
          vote_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'song_requests_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'song_requests_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'song_requests_fulfilled_song_id_fkey';
            columns: ['fulfilled_song_id'];
            isOneToOne: false;
            referencedRelation: 'songs';
            referencedColumns: ['id'];
          },
        ];
      };
      song_revisions: {
        Row: {
          body: string;
          created_at: string;
          edited_by: string | null;
          id: number;
          song_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          edited_by?: string | null;
          id?: never;
          song_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          edited_by?: string | null;
          id?: never;
          song_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'song_revisions_edited_by_fkey';
            columns: ['edited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'song_revisions_edited_by_fkey';
            columns: ['edited_by'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'song_revisions_song_id_fkey';
            columns: ['song_id'];
            isOneToOne: false;
            referencedRelation: 'songs';
            referencedColumns: ['id'];
          },
        ];
      };
      songs: {
        Row: {
          artist: string;
          body: string;
          capo: number;
          created_at: string;
          credit_name: string | null;
          id: string;
          key: string | null;
          kind: Database['public']['Enums']['song_kind'];
          lang: Database['public']['Enums']['song_lang'];
          legacy_id: string | null;
          like_count: number;
          moderation_note: string | null;
          owner_id: string | null;
          popularity: number;
          review_flags: string[];
          reviewed_at: string | null;
          reviewed_by: string | null;
          rights_confirmed: boolean;
          slug: string;
          source: Database['public']['Enums']['song_source'];
          status: Database['public']['Enums']['content_status'];
          strum_pattern: string | null;
          tempo: number | null;
          title: string;
          title_latin: string | null;
          updated_at: string;
          video_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          artist?: string;
          body: string;
          capo?: number;
          created_at?: string;
          credit_name?: string | null;
          id?: string;
          key?: string | null;
          kind?: Database['public']['Enums']['song_kind'];
          lang: Database['public']['Enums']['song_lang'];
          legacy_id?: string | null;
          like_count?: number;
          moderation_note?: string | null;
          owner_id?: string | null;
          popularity?: number;
          review_flags?: string[];
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rights_confirmed?: boolean;
          slug: string;
          source?: Database['public']['Enums']['song_source'];
          status?: Database['public']['Enums']['content_status'];
          strum_pattern?: string | null;
          tempo?: number | null;
          title: string;
          title_latin?: string | null;
          updated_at?: string;
          video_url?: string | null;
        };
        Update: {
          artist?: string;
          body?: string;
          capo?: number;
          created_at?: string;
          credit_name?: string | null;
          id?: string;
          key?: string | null;
          kind?: Database['public']['Enums']['song_kind'];
          lang?: Database['public']['Enums']['song_lang'];
          legacy_id?: string | null;
          like_count?: number;
          moderation_note?: string | null;
          owner_id?: string | null;
          popularity?: number;
          review_flags?: string[];
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rights_confirmed?: boolean;
          slug?: string;
          source?: Database['public']['Enums']['song_source'];
          status?: Database['public']['Enums']['content_status'];
          strum_pattern?: string | null;
          tempo?: number | null;
          title?: string;
          title_latin?: string | null;
          updated_at?: string;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'songs_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'songs_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'songs_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'songs_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      user_progress: {
        Row: {
          badges: string[];
          ear_best: number;
          onboarding: Json | null;
          settings: NonNullable<Json>;
          shared_count: number;
          today_plan: Json | null;
          updated_at: string;
          user_id: string;
          xp: number;
        };
        ComputedFields: never;
        Insert: {
          badges?: string[];
          ear_best?: number;
          onboarding?: Json | null;
          settings?: NonNullable<Json>;
          shared_count?: number;
          today_plan?: Json | null;
          updated_at?: string;
          user_id?: string;
          xp?: number;
        };
        Update: {
          badges?: string[];
          ear_best?: number;
          onboarding?: Json | null;
          settings?: NonNullable<Json>;
          shared_count?: number;
          today_plan?: Json | null;
          updated_at?: string;
          user_id?: string;
          xp?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'user_progress_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'user_progress_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'public_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null;
          display_name: string | null;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          display_name?: string | null;
          id?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          display_name?: string | null;
          id?: string | null;
        };
        Relationships: [];
      };
      report_queue: {
        Row: {
          created_at: string;
          details: string | null;
          id: string;
          open_reports: number | null;
          reason: Database['public']['Enums']['report_reason'];
          status: Database['public']['Enums']['report_status'];
          target_id: string;
          target_slug: string | null;
          target_status: string | null;
          target_title: string | null;
          target_type: Database['public']['Enums']['report_target'];
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      can_contribute: { Args: Record<PropertyKey, never>; Returns: boolean };
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      find_users: {
        Args: { q: string };
        Returns: {
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          is_banned: boolean;
          role: Database['public']['Enums']['user_role'];
        }[];
      };
      get_progress: { Args: Record<PropertyKey, never>; Returns: Json };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_moderator: { Args: Record<PropertyKey, never>; Returns: boolean };
      lyric_line_count: { Args: { body: string }; Returns: number };
      moderate: {
        Args: {
          action: string;
          note?: string;
          patch?: Json;
          target: Database['public']['Enums']['report_target'];
          target_id: string;
        };
        Returns: undefined;
      };
      set_banned: { Args: { banned: boolean; user_id: string }; Returns: undefined };
      set_role: { Args: { new_role: Database['public']['Enums']['user_role']; user_id: string }; Returns: undefined };
      show_limit: { Args: Record<PropertyKey, never>; Returns: number };
      show_trgm: { Args: { '': string }; Returns: string[] };
      similar_songs: {
        Args: { song: string };
        Returns: {
          artist: string;
          id: string;
          score: number;
          slug: string;
          title: string;
        }[];
      };
      sync_progress: { Args: { payload: Json; replace?: boolean }; Returns: Json };
    };
    Enums: {
      class_level: 'beginner' | 'all' | 'intermediate' | 'advanced';
      class_mode: 'physical' | 'online' | 'both';
      content_status: 'pending' | 'approved' | 'rejected' | 'taken_down';
      report_reason: 'copyright' | 'wrong_chords' | 'spam' | 'offensive' | 'personal_info' | 'other';
      report_status: 'open' | 'resolved' | 'dismissed';
      report_target: 'song' | 'class' | 'request';
      request_status: 'open' | 'fulfilled' | 'removed';
      song_kind: 'lyrics_chords' | 'chords_only';
      song_lang: 'si' | 'en' | 'ta' | 'instrumental';
      song_source: 'starter' | 'editorial' | 'community';
      user_role: 'user' | 'moderator' | 'admin';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema['Tables'] & DefaultSchema['Views']) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      class_level: ['beginner', 'all', 'intermediate', 'advanced'],
      class_mode: ['physical', 'online', 'both'],
      content_status: ['pending', 'approved', 'rejected', 'taken_down'],
      report_reason: ['copyright', 'wrong_chords', 'spam', 'offensive', 'personal_info', 'other'],
      report_status: ['open', 'resolved', 'dismissed'],
      report_target: ['song', 'class', 'request'],
      request_status: ['open', 'fulfilled', 'removed'],
      song_kind: ['lyrics_chords', 'chords_only'],
      song_lang: ['si', 'en', 'ta', 'instrumental'],
      song_source: ['starter', 'editorial', 'community'],
      user_role: ['user', 'moderator', 'admin'],
    },
  },
} as const;
