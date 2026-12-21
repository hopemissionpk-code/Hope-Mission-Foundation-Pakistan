import type { ComponentProps } from "react";
import { cities, citiesByProvince } from "@/lib/cities";

type Props = Omit<ComponentProps<"select">, "children" | "defaultValue"> & { defaultValue?: string; placeholder?: string; province?: string };

// The city dropdown for every form. Pass `province` (even "") to list only that province's cities.
export default function CitySelect({ defaultValue = "", placeholder = "Select city", province, ...props }: Props) {
  const groups = Object.entries(citiesByProvince).filter(([p]) => province === undefined || p === province);
  return (
    <select {...props} defaultValue={defaultValue}>
      <option value="" disabled={props.required}>{province === "" ? "Select province first" : placeholder}</option>
      {/* Older records hold typed-in cities; keep theirs so saving the form does not change it. */}
      {defaultValue && !cities.includes(defaultValue) && <option>{defaultValue}</option>}
      {groups.map(([p, list]) => (
        <optgroup key={p} label={p}>{list.map((c) => <option key={c}>{c}</option>)}</optgroup>
      ))}
    </select>
  );
}
