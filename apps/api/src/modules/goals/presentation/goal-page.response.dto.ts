import { pageOf, type Page } from '../../../common/page.js';
import type { GoalDetailsView } from '../application/goal-repository.js';
import { GoalDetailsResponseDto } from './goal.response.dto.js';

export class GoalPageResponseDto extends pageOf(
  GoalDetailsResponseDto,
  'GoalPageResponseDto',
) {
  static from(page: Page<GoalDetailsView>): GoalPageResponseDto {
    return Object.assign(new GoalPageResponseDto(), {
      items: page.items.map((item) => GoalDetailsResponseDto.from(item)),
      nextCursor: page.nextCursor,
    });
  }
}
