import React from "react";
import { MedicalDNALoader } from "@/components/common/MedicalDNALoader";

export default function Loading() {
  return (
    <div className="min-h-[60vh] w-full flex items-center justify-center p-6">
      <MedicalDNALoader
        size={64}
        speed={2.2}
        text="Loading Medical LMS..."
      />
    </div>
  );
}
