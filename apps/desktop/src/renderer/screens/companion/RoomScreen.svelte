<script lang="ts">
  import { pointsPerStage } from "@pomodoro/core/companion";
  import Meter from "../../components/display/Meter.svelte";
  import Inspector from "../../components/layout/Inspector.svelte";
  import Page from "../../components/layout/Page.svelte";
  import Section from "../../components/layout/Section.svelte";
  import { common } from "../../components/shared/common.styles.ts";
  import { app } from "../../state/app.svelte.ts";
  import NextItems from "./NextItems.svelte";
  import PetPicker from "./PetPicker.svelte";
  import RoomScene from "./RoomScene.svelte";
  import { attrs, progress } from "./room.styles.ts";

  const room = $derived(app.room);
  const ahead = $derived(
    room.next
      ? `${room.toNextStage} to stage ${room.stage + 1}${room.next.stage === room.stage + 1 ? ` · ${room.next.name}` : ""}`
      : "Room complete",
  );
</script>

<Page title="Room" sub={`${app.companion.name} grows the room from your real focus time.`}>
  <RoomScene />
  <div {...attrs(progress.root)}>
    <div>
      <div {...attrs(common.overline)}>Stage {room.stage}</div>
      <h3 {...attrs(common.heading, progress.title)}>
        {room.stagePoints} of {pointsPerStage} points
      </h3>
    </div>
    <span {...attrs(common.caption)}>{ahead}</span>
    <Meter percent={room.fraction * 100} label="Room progress" xstyle={progress.meter} />
  </div>
  <p {...attrs(common.caption, progress.note)}>
    One point per focus minute and five per finished task. Missed days never take anything away.
  </p>
</Page>
<Inspector label="Companion" title="Companion" caption="Pick who works beside you." spacing="snug">
  <PetPicker />
  <Section title="Next items" space="sm">
    <NextItems />
  </Section>
</Inspector>
