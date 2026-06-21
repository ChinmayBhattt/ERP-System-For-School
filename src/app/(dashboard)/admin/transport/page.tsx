import { PageHeader } from "@/components/layout/dashboard-shell";
import { TransportManagement } from "@/components/modules/transport-management";
import { getVehicles, getRoutes, getRouteAssignments } from "@/lib/actions/transport";
import { getStudents } from "@/lib/actions/people";
import type { RouteStop } from "@/lib/db/schema";

export default async function TransportPage() {
  const [vehicles, routesRaw, assignments, students] = await Promise.all([
    getVehicles(),
    getRoutes(),
    getRouteAssignments(),
    getStudents(),
  ]);

  const routes = routesRaw.map((r) => ({
    ...r,
    stops: (r.stops as RouteStop[]) ?? [],
  }));

  return (
    <div>
      <PageHeader title="Transport" description="Manage buses, routes, and student assignments" />
      <TransportManagement
        vehicles={vehicles}
        routes={routes}
        assignments={assignments}
        students={students}
      />
    </div>
  );
}
