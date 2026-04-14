"use client";

import { useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";
import type { FactorAsset } from "@/types/research";

type FactorDistributionChartProps = {
  assets: FactorAsset[];
};

export function FactorDistributionChart({
  assets,
}: FactorDistributionChartProps) {
  const ref = useRef<SVGSVGElement>(null);
  const bars = useMemo(
    () =>
      assets.map((asset) => ({
        label: asset.asset,
        value: asset.model_score,
      })),
    [assets],
  );

  useEffect(() => {
    if (!ref.current) {
      return;
    }

    const width = 560;
    const height = 320;
    const margin = { top: 20, right: 20, bottom: 40, left: 48 };

    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();
    svg.attr("viewBox", `0 0 ${width} ${height}`);

    const x = d3
      .scaleBand()
      .domain(bars.map((bar) => bar.label))
      .range([margin.left, width - margin.right])
      .padding(0.2);

    const y = d3
      .scaleLinear()
      .domain([0, d3.max(bars, (bar) => bar.value) ?? 1])
      .nice()
      .range([height - margin.bottom, margin.top]);

    const xAxis = d3.axisBottom(x);
    const yAxis = d3.axisLeft(y).ticks(5).tickFormat(d3.format(".0%"));

    svg
      .append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(xAxis)
      .call((selection) =>
        selection.selectAll("text").attr("fill", "#a8ada6").style("font-size", "12px"),
      )
      .call((selection) =>
        selection.selectAll("path,line").attr("stroke", "rgba(255,255,255,0.15)"),
      );

    svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(yAxis)
      .call((selection) =>
        selection.selectAll("text").attr("fill", "#a8ada6").style("font-size", "12px"),
      )
      .call((selection) =>
        selection.selectAll("path,line").attr("stroke", "rgba(255,255,255,0.15)"),
      );

    svg
      .append("g")
      .selectAll("rect")
      .data(bars)
      .join("rect")
      .attr("x", (bar) => x(bar.label) ?? 0)
      .attr("y", (bar) => y(bar.value))
      .attr("width", x.bandwidth())
      .attr("height", (bar) => height - margin.bottom - y(bar.value))
      .attr("rx", 6)
      .attr("fill", (_, index) =>
        ["#2f9f87", "#f4b942", "#d96b4b", "#9cc26b", "#d47a8e"][index % 5],
      );

    svg
      .append("g")
      .selectAll("text")
      .data(bars)
      .join("text")
      .attr("x", (bar) => (x(bar.label) ?? 0) + x.bandwidth() / 2)
      .attr("y", (bar) => y(bar.value) - 10)
      .attr("text-anchor", "middle")
      .attr("fill", "#f4f1ea")
      .style("font-size", "12px")
      .text((bar) => `${(bar.value * 100).toFixed(0)}%`);
  }, [bars]);

  return (
    <svg
      ref={ref}
      className="h-auto w-full"
      role="img"
      aria-label="Factor distribution chart"
    />
  );
}
