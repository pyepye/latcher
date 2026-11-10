import { defineRoute } from '@latcher/apigateway';

import { findTodos } from '../utils/dynamodb.js';
import { renderTodosPage } from '../views.js';

export const showTodos = defineRoute({
  filters: {
    method: 'GET',
    path: '/',
  },
  responseType: 'html',
}).handle(async () => {
  const todos = await findTodos();
  return renderTodosPage(todos);
});
