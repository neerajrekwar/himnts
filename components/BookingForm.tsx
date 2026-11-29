"use client";

import { useState } from "react";
import {
  Button,
  Input,
  Label,
  ListBox,
  Select,
  Surface,
  TextField,
} from "@heroui/react";
import { Booking } from "@/types/booking";

const PACKAGES = [
  { id: "Birthday Package", label: "Birthday Package" },
  { id: "Baby Shower Package", label: "Baby Shower Package" },
  { id: "Valentine's Day Package", label: "Valentine's Day Package" },
  { id: "Custom Package", label: "Custom Package" },
];

export default function BookingForm() {
  const [form, setForm] = useState<Booking>({
    name: "",
    email: "",
    date: "",
    time: "",
    packageName: "Birthday Package",
  });
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage(`Booking queued successfully! Reference ID: ${data.id}`);
        setForm({
          name: "",
          email: "",
          date: "",
          time: "",
          packageName: "Birthday Package",
        });
      } else {
        setMessage(data.error || "Failed to queue booking");
      }
    } catch {
      setMessage("Error: Unable to submit booking.");
    }
  };

  return (
    <Surface className="p-6 max-w-md mx-auto rounded-2xl border border-border shadow-md">
      <h1 className="text-xl font-semibold mb-4 text-foreground">
        Book Balloon Decoration
      </h1>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <TextField
          fullWidth
          isRequired
          value={form.name}
          onChange={(value) => setForm({ ...form, name: value })}
        >
          <Label>Name</Label>
          <Input type="text" />
        </TextField>

        <TextField
          fullWidth
          isRequired
          value={form.email}
          onChange={(value) => setForm({ ...form, email: value })}
        >
          <Label>Email</Label>
          <Input type="email" />
        </TextField>

        <TextField
          fullWidth
          isRequired
          value={form.date}
          onChange={(value) => setForm({ ...form, date: value })}
        >
          <Label>Date</Label>
          <Input type="date" />
        </TextField>

        <TextField
          fullWidth
          isRequired
          value={form.time}
          onChange={(value) => setForm({ ...form, time: value })}
        >
          <Label>Time</Label>
          <Input type="time" />
        </TextField>

        <Select
          fullWidth
          value={form.packageName}
          onChange={(key) => {
            if (key !== null) {
              setForm({ ...form, packageName: String(key) });
            }
          }}
        >
          <Label>Package Name</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {PACKAGES.map((pkg) => (
                <ListBox.Item
                  key={pkg.id}
                  id={pkg.id}
                  textValue={pkg.label}
                >
                  {pkg.label}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>

        <Button fullWidth type="submit" variant="primary">
          Submit Booking
        </Button>
      </form>
      {message && <p className="mt-4 text-sm text-success">{message}</p>}
    </Surface>
  );
}
