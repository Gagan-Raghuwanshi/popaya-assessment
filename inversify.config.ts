import { Container } from "inversify";
import { UserController } from "./src/controllers/user.controller";
import { UserService } from "./src/services/user.service";
import { LeadController } from "./src/controllers/lead.controller";
import { LeadService } from "./src/services/lead.service";

const container = new Container();

// Original User module
container.bind<UserController>(UserController).toSelf();
container.bind<UserService>(UserService).toSelf();

// Lead profiling module
container.bind<LeadController>(LeadController).toSelf();
container.bind<LeadService>(LeadService).toSelf();

export default container;