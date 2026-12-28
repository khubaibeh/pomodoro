<script lang="ts">
  import MiniScreen from "./screens/mini/MiniScreen.svelte";
  import AppShell from "./screens/shell/AppShell.svelte";
  import { app } from "./state/app.svelte.ts";
  import { attrs, darkColors, darkShadows, styles } from "./styles.ts";

  const dark = $derived(app.settings.dark);
</script>

<div
  {...attrs(
    styles.root,
    dark && darkColors,
    dark && darkShadows,
    dark && styles.dark,
    app.role === "mini" && styles.floating,
  )}
>
  {#if app.role === "mini"}
    <MiniScreen />
  {:else}
    <AppShell />
  {/if}
</div>
