const express = require("express");
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
app.use(cors());

const FFMPEG_PATH = "C:\\replay-mvp\\ffmpeg\\bin\\ffmpeg.exe";

const SEGMENTS_PATH = path.resolve(__dirname, "../ffmpeg/videos/segments");
const REPLAYS_PATH = path.resolve(__dirname, "../ffmpeg/videos/replays");

const SEGMENT_DURATION = 1;
const REPLAY_DURATION = 20;

app.use("/videos", express.static(path.resolve(__dirname, "../ffmpeg/videos")));

function cleanupOldSegments() {
  const files = fs
    .readdirSync(SEGMENTS_PATH)
    .filter((f) => f.endsWith(".mp4"))
    .sort();

  const maxSegments = REPLAY_DURATION / SEGMENT_DURATION;

  if (files.length > maxSegments) {
    const toDelete = files.slice(0, files.length - maxSegments);

    toDelete.forEach((file) => {
      const filePath = path.join(SEGMENTS_PATH, file);
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        console.warn("Erro ao deletar:", filePath);
      }
    });
  }
}

setInterval(cleanupOldSegments, 5000);

app.post("/replay", (req, res) => {
  try {
    cleanupOldSegments();

    const files = fs
      .readdirSync(SEGMENTS_PATH)
      .filter((f) => f.endsWith(".mp4"))
      .sort();

    if (files.length < 5) {
      return res.status(400).send("Aguardando buffer...");
    }

    const segmentsNeeded = Math.ceil(REPLAY_DURATION / SEGMENT_DURATION);

    const selected = files.slice(-(segmentsNeeded + 1), -1);

    const listPath = path.resolve(__dirname, "list.txt");

    const listContent = selected
      .map((f) => `file '${path.join(SEGMENTS_PATH, f)}'`)
      .join("\n");

    fs.writeFileSync(listPath, listContent);

    const tempOutput = path.join(REPLAYS_PATH, `temp_${Date.now()}.mp4`);
    const finalOutput = path.join(REPLAYS_PATH, `replay_${Date.now()}.mp4`);

    exec(
      `"${FFMPEG_PATH}" -f concat -safe 0 -i "${listPath}" -c copy "${tempOutput}"`,
      (err) => {
        if (err) {
          console.error(err);
          return res.status(500).send("Erro concat");
        }

        exec(
          `"${FFMPEG_PATH}" -ss 0 -i "${tempOutput}" -t ${REPLAY_DURATION} -c copy "${finalOutput}"`,
          (err2) => {
            if (err2) {
              console.error(err2);
              return res.status(500).send("Erro corte");
            }

            try {
              fs.unlinkSync(tempOutput);
            } catch {}

            const fileName = finalOutput.split("replays\\")[1];

            res.send(`videos/replays/${fileName}`);
          },
        );
      },
    );
  } catch (error) {
    console.error(error);
    res.status(500).send("Erro interno");
  }
});

app.listen(3001, () => {
  console.log("🚀 Backend rodando em http://localhost:3001");
});
