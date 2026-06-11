import "reflect-metadata";
import { InversifyExpressServer } from "inversify-express-utils";
import express from "express";
import container from "../inversify.config.ts";

const server = new InversifyExpressServer(container);

server.setConfig((app) => {
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
});

const app = server.build();
const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
});