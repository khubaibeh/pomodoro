<script lang="ts">
  import { attrs, styles } from "./styles.ts";
</script>

<main {...attrs(styles.screen)}>
  <h1 {...attrs(styles.greeting)}>Hello world</h1>
</main>
