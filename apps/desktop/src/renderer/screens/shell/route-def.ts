import type { Component } from "svelte";

export type RouteDef = {
  readonly title: string;
  readonly parent?: string;
  readonly screen: () => Component;
};

export type RouteDefs = Readonly<Record<string, RouteDef>>;
