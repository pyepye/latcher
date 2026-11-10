import { defineRoute, NotFound } from '@latcher/apigateway';

import { updateDone } from '../utils/dynamodb.js';
import { DoneFormSchema } from '../utils/schemas.js';
import { renderTodoItem } from '../views.js';

export const setTodoDone = defineRoute({
  filters: {
    method: 'PATCH',
    path: '/todos/:id',
  },
  responseType: 'html',
  bodySchema: DoneFormSchema,
}).handle(async (request) => {
  const { id } = request.path;

  const todo = await updateDone(id, request.body.done);
  if (!todo) throw NotFound(`To-do ${id} not found`);

  return renderTodoItem(todo);
});
