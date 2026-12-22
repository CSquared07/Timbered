export type Project = {
  id: number; slug: string; title: string; description: string | null; category: string;
  difficulty: number; active_hours: number; est_cost_usd: number; primary_wood: string | null;
  is_paid: boolean; is_demo: boolean; save_count: number; published_at: string | null;
  cover_path?: string | null;
  instructions?: string | null; profiles?: { username: string } | null;
};
export type Material = { id: number; name: string; species: string | null; min_length_in: number; min_width_in: number; quantity: number; est_price_usd: number; sort_order: number };
export type Tool = { id: number; tool_name: string; is_required: boolean };
export type ProjectDetail = Project & { project_materials: Material[]; project_tools: Tool[] };
export const DIFFICULTY = ["", "Beginner", "Intermediate", "Advanced", "Expert"];
export const CATEGORIES = ["Shelving","Outdoor furniture","Garden","Storage","Home decor","Rustic","Gifts","Fishing and hunting"];
