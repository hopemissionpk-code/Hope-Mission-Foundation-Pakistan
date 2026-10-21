import { exportCsv } from "../../applications/export";

export const GET = (req: Request) => exportCsv("volunteer", req);
