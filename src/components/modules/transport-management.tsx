"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createVehicle,
  createRoute,
  assignStudentToRoute,
} from "@/lib/actions/transport";
import type { RouteStop } from "@/lib/db/schema";

type Vehicle = { id: string; busNumber: string; capacity: number; driverName: string };
type Route = { id: string; name: string; busNumber: string | null; stops: RouteStop[] };
type Assignment = {
  id: string;
  firstName: string;
  lastName: string;
  routeName: string;
  pickupStop: string;
};

export function TransportManagement({
  vehicles,
  routes,
  assignments,
  students,
}: {
  vehicles: Vehicle[];
  routes: Route[];
  assignments: Assignment[];
  students: { id: string; firstName: string; lastName: string }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [stops, setStops] = useState<RouteStop[]>([{ name: "Stop 1", time: "07:30" }]);
  const [selectedRoute, setSelectedRoute] = useState(routes[0]?.id ?? "");

  const selectedRouteData = routes.find((r) => r.id === selectedRoute);

  return (
    <Tabs defaultValue="routes">
      <TabsList>
        <TabsTrigger value="routes">Routes</TabsTrigger>
        <TabsTrigger value="vehicles">Vehicles</TabsTrigger>
        <TabsTrigger value="assign">Assignments</TabsTrigger>
      </TabsList>

      <TabsContent value="vehicles" className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Add Vehicle</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createVehicle({
                      busNumber: form.get("busNumber") as string,
                      capacity: parseInt(form.get("capacity") as string),
                      driverName: form.get("driverName") as string,
                      driverContact: form.get("driverContact") as string,
                    });
                    toast.success("Vehicle added");
                    router.refresh();
                  } catch {
                    toast.error("Failed to add vehicle");
                  }
                });
              }}
            >
              <Input name="busNumber" placeholder="Bus number" required />
              <Input name="capacity" type="number" placeholder="Capacity" required />
              <Input name="driverName" placeholder="Driver name" required />
              <Input name="driverContact" placeholder="Driver contact" required />
              <Button type="submit" disabled={isPending}>Add Vehicle</Button>
            </form>
          </CardContent>
        </Card>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bus</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Driver</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vehicles.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>{v.busNumber}</TableCell>
                  <TableCell>{v.capacity}</TableCell>
                  <TableCell>{v.driverName}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="routes" className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Create Route</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await createRoute({
                      name: form.get("name") as string,
                      vehicleId: (form.get("vehicleId") as string) || undefined,
                      stops,
                    });
                    toast.success("Route created");
                    router.refresh();
                  } catch {
                    toast.error("Failed to create route");
                  }
                });
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Input name="name" placeholder="Route name" required />
                <Select name="vehicleId">
                  <SelectTrigger><SelectValue placeholder="Vehicle" /></SelectTrigger>
                  <SelectContent>
                    {vehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>{v.busNumber}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Stops</Label>
                {stops.map((stop, i) => (
                  <div key={i} className="flex gap-2">
                    <Input
                      value={stop.name}
                      onChange={(e) => {
                        const updated = [...stops];
                        updated[i] = { ...stop, name: e.target.value };
                        setStops(updated);
                      }}
                      placeholder="Stop name"
                    />
                    <Input
                      value={stop.time}
                      onChange={(e) => {
                        const updated = [...stops];
                        updated[i] = { ...stop, time: e.target.value };
                        setStops(updated);
                      }}
                      placeholder="Time"
                      className="w-28"
                    />
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => setStops([...stops, { name: "", time: "" }])}>
                  Add Stop
                </Button>
              </div>
              <Button type="submit" disabled={isPending}>Create Route</Button>
            </form>
          </CardContent>
        </Card>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Route</TableHead>
                <TableHead>Bus</TableHead>
                <TableHead>Stops</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {routes.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.name}</TableCell>
                  <TableCell>{r.busNumber ?? "—"}</TableCell>
                  <TableCell>{(r.stops as RouteStop[]).map((s) => s.name).join(" → ")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>

      <TabsContent value="assign" className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Assign Student to Route</CardTitle></CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    await assignStudentToRoute({
                      studentId: form.get("studentId") as string,
                      routeId: form.get("routeId") as string,
                      pickupStop: form.get("pickupStop") as string,
                    });
                    toast.success("Student assigned");
                    router.refresh();
                  } catch {
                    toast.error("Failed to assign student");
                  }
                });
              }}
            >
              <Select name="studentId" required>
                <SelectTrigger><SelectValue placeholder="Student" /></SelectTrigger>
                <SelectContent>
                  {students.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.firstName} {s.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select name="routeId" value={selectedRoute} onValueChange={(v) => setSelectedRoute(v ?? "")} required>
                <SelectTrigger><SelectValue placeholder="Route" /></SelectTrigger>
                <SelectContent>
                  {routes.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select name="pickupStop" required>
                <SelectTrigger><SelectValue placeholder="Pickup stop" /></SelectTrigger>
                <SelectContent>
                  {(selectedRouteData?.stops as RouteStop[] ?? []).map((s) => (
                    <SelectItem key={s.name} value={s.name}>{s.name} ({s.time})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" disabled={isPending}>Assign</Button>
            </form>
          </CardContent>
        </Card>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Pickup Stop</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>{a.firstName} {a.lastName}</TableCell>
                  <TableCell>{a.routeName}</TableCell>
                  <TableCell>{a.pickupStop}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TabsContent>
    </Tabs>
  );
}
