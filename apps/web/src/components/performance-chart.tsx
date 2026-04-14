"use client";

import { useEffect, useRef } from "react";
import * as d3 from "d3";
import type { BacktestPoint } from "@/types/research";

type PerformanceChartProps = {
  curve: BacktestPoint[];
};

export function PerformanceChart({ curve }: PerformanceChartProps) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ref.current) {
      return;
    }

    const width = 760;
    const height = 320;
    const margin = { top: 20, right: 20, bottom: 40, left: 48 };
    const data = curve.map((point) => ({
      ...point,
      parsedDate: new Date(point.date),
    }));

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();
    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const x = d3
      .scaleTime()
      .domain(d3.extent(data, (point) => point.parsedDate) as [Date, Date])
      .range([margin.left, width - margin.right]);

    const y = d3
      .scaleLinear()
      .domain([
        d3.min(data, (point) => Math.min(point.equity, point.benchmark)) ?? 0.9,
        d3.max(data, (point) => Math.max(point.equity, point.benchmark)) ?? 1.4,
      ])
      .nice()
      .range([height - margin.bottom, margin.top]);

    const line = d3
      .line<(typeof data)[number]>()
      .x((point) => x(point.parsedDate))
      .y((point) => y(point.equity))
      .curve(d3.curveMonotoneX);

    const benchmarkLine = d3
      .line<(typeof data)[number]>()
      .x((point) => x(point.parsedDate))
      .y((point) => y(point.benchmark))
      .curve(d3.curveMonotoneX);

    svg
      .append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(5))
      .call((selection) =>
        selection.selectAll("text").attr("fill", "#a8ada6").style("font-size", "12px"),
      )
      .call((selection) =>
        selection.selectAll("path,line").attr("stroke", "rgba(255,255,255,0.15)"),
      );

    svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5))
      .call((selection) =>
        selection.selectAll("text").attr("fill", "#a8ada6").style("font-size", "12px"),
      )
      .call((selection) =>
        selection.selectAll("path,line").attr("stroke", "rgba(255,255,255,0.15)"),
      );

    svg
      .append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", "#2f9f87")
      .attr("stroke-width", 3)
      .attr("d", line);

    svg
      .append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", "#f4b942")
      .attr("stroke-width", 2.5)
      .attr("stroke-dasharray", "7 6")
      .attr("d", benchmarkLine);
  }, [curve]);

  return (
    <svg
      ref={ref}
      className="h-auto w-full"
      role="img"
      aria-label="Strategy performance curve"
    />
  );
}
