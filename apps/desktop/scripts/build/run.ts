import { NodeRuntime } from "@effect/platform-node";
import { bundleNode } from "./bundle.ts";

NodeRuntime.runMain(bundleNode(true));
