// Builds (or finds) the sandbox image for an app commit.
//   npm run image -- [git ref, default HEAD]
import { Daytona } from "@daytona/sdk";
import { ensureImage } from "../src/image.ts";

const daytona = new Daytona();
const result = await ensureImage(daytona.v2, { ref: process.argv[2], log: (chunk) => process.stdout.write(chunk) });
console.log(
  JSON.stringify(
    { image: result.name, id: result.image.id, appCommit: result.app.commit, appTree: result.app.tree, region: result.image.region, built: result.built },
    null,
    2,
  ),
);
await daytona.close();
