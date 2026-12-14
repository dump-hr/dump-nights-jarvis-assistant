import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Tool } from './tool';

const SKILLS_DIR = join(__dirname, '..', 'skills');

export function createSkillTools(): Tool[] {
  const skillNames = readdirSync(SKILLS_DIR);

  const loadSkill: Tool = {
    definition: {
      name: 'load_skill',
      description:
        'Loads detailed instructions for a task. Call it before doing a task that has a skill, then follow the instructions.',
      parameters: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'Name of the skill to load.',
            enum: skillNames,
          },
        },
        required: ['name'],
      },
    },
    async execute({ name }: { name: string }) {
      if (!skillNames.includes(name)) {
        throw new Error(`Skill not found: ${name}`);
      }
      return readFile(join(SKILLS_DIR, name, 'SKILL.md'), 'utf-8');
    },
  };

  return [loadSkill];
}
