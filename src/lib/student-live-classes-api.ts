import { API_BASE, authFetch } from "./auth-api";

/** The online class (Zoom) link of one of the student's batches */
export interface StudentLiveClass {
  batchId: number;
  batchName: string;
  courseId: number;
  courseName: string;
  url: string;
}

/** The links the signed-in student may use right now. Calls GET /api/students/live-classes */
export async function fetchStudentLiveClassesApi(): Promise<StudentLiveClass[]> {
  const res = await authFetch(`${API_BASE}/students/live-classes`, { cache: "no-store" });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to load live classes");
  }
  return (json.data as StudentLiveClass[]).filter((c) => c.url.startsWith("https://"));
}
