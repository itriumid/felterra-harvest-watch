// Gives a new checkout what the local server needs. Keeps a .dev.vars that's already there.
import { constants, copyFileSync, existsSync } from 'node:fs';

if (!existsSync('.dev.vars'))
	copyFileSync('.dev.vars.example', '.dev.vars', constants.COPYFILE_EXCL);
