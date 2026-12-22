// Cover photos live in the public "covers" bucket. The database stores only the file path.
export const COVER_PATH_RE = /^[0-9a-f-]{36}\/[0-9a-f]{24}\.jpg$/;
export const coverUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/covers/${path}`;
export const MAX_UPLOAD_BYTES = 1_500_000;
