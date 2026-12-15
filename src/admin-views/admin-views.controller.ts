import {
  Controller,
  Get,
  Post,
  Render,
  Body,
  Res,
  Req,
  UseGuards,
  Query,
  Param,
  ParseIntPipe,
  UnauthorizedException,
} from '@nestjs/common';
import { Response } from 'express';
import { AdminAuthService } from 'src/admin/auth/admin-auth.service';
import { AdminJwtGuard } from 'src/admin/auth/admin-jwt.guard';
import { AdminViewsService } from './admin-views-service';
import { ApiExcludeController } from '@nestjs/swagger';
import { GetEventsFilterDto } from 'src/event/dtos/get-events-query.dto';
import { Helper } from 'src/utils/helper';
import { GetChallengesQueryDto } from 'src/challenges/dtos/get-challenges-query.dto';
import { COMMUNITY_LABELS } from 'src/challenges/community-labels';
import { GetCounsellingsFilterDto } from 'src/counselling/dtos/get-counselling-filter.dto';
import { GetCounsellingBookingsFilterDto } from 'src/counselling/dtos/get-counselling-booking-filter.dto';
import { AdminBooksQueryDto } from 'src/books/dtos/admin-books-query.dto';
import { AdminListCoursesQueryDto } from 'src/courses/dtos/admin-list-courses.query.dto';
import { NuggetSearchQueryDto } from 'src/nuggets/dtos/nugget-search-query.dto';
import { LearningPathAdminService } from 'src/learning-path/learning-path-admin.service';
import { PreferencesService } from 'src/preferences/preferences.service';
import { AdminCoursesService } from 'src/courses/admin-courses.service';
import {
  AppContentService,
  CATEGORY_KEYS,
  CATEGORY_LABELS,
} from 'src/app-content/app-content.service';

@Controller('admin-views')
@ApiExcludeController()
export class AdminViewsController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
    private readonly viewsService: AdminViewsService,
    private readonly learningPathAdminService: LearningPathAdminService,
    private readonly preferencesService: PreferencesService,
    private readonly appContentService: AppContentService,
    private readonly adminCoursesService: AdminCoursesService,
  ) {}

  @Get('learning-paths')
  @UseGuards(AdminJwtGuard)
  @Render('learning-paths')
  async getLearningPaths(@Req() req: { user: unknown; originalUrl: string }) {
    return {
      admin: req.user,
      ...(await this.learningPathAdminService.overview()),
      currentPath: req.originalUrl,
    };
  }

  @Get('category-descriptions')
  @UseGuards(AdminJwtGuard)
  @Render('category-descriptions')
  async getCategoryDescriptions(
    @Req() req: { user: unknown; originalUrl: string },
  ) {
    const { descriptions } =
      await this.appContentService.getCategoryDescriptions();
    return {
      admin: req.user,
      categories: CATEGORY_KEYS.map((key) => ({
        key,
        label: CATEGORY_LABELS[key],
        value: descriptions[key],
      })),
      currentPath: req.originalUrl,
    };
  }

  @Get('login')
  @Render('login')
  getLoginPage() {
    return { error: null, email: '' };
  }

  @Post('login')
  async login(
    @Body('email') email: string,
    @Body('password') password: string,
    @Res() res: Response,
  ) {
    try {
      const { token } = await this.adminAuthService.login({
        email_address: email,
        password,
      });

      res.cookie('admin_token', token, {
        httpOnly: true,
        secure: false, // change to true when using HTTPS
        maxAge: 1000 * 60 * 60, // 1 hour
      });

      return res.redirect('/admin-views/dashboard');
    } catch (err) {
      if (!(err instanceof UnauthorizedException)) throw err;
      return res.status(401).render('login', {
        error: 'Invalid email or password',
        email,
      });
    }
  }

  // 🔐 Protected admin dashboard
  @Get('dashboard')
  @UseGuards(AdminJwtGuard)
  @Render('dashboard')
  async getDashboard(@Req() req: any) {
    const dashboard = await this.viewsService.getDashboardSummary();

    return { admin: req.user, dashboard };
  }

  @Get('users')
  @UseGuards(AdminJwtGuard)
  @Render('users')
  async getUsers(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('q') q?: string,
  ) {
    const pageNumber = Number(page) || 1;

    const response = await this.viewsService.listUsers({
      page: pageNumber,
      q: q || '',
      pageSize: 20,
    });
    const referralAnswers = await this.preferencesService.referralAnswersFor(
      response.items.map((user) => user.id),
    );

    return {
      admin: req.user,
      items: response.items.map((user) => ({
        ...user,
        heardAboutUs: referralAnswers.get(user.id) ?? null,
      })),
      meta: response.meta,
      q: q || '',
      currentPath: req.originalUrl,
    };
  }

  @Get('events')
  @UseGuards(AdminJwtGuard)
  @Render('events')
  async getEvents(@Req() req: any, @Query() query: GetEventsFilterDto) {
    const response = await this.viewsService.listEvents(query);
    return {
      admin: req.user,
      items: response.items,
      meta: response.meta,
      filters: {
        q: query.q || '',
        type: query.type || '',
        upcomingOnly: !!query.upcomingOnly,
      },
      q: '',
      currentPath: req.originalUrl,
      formatDate: Helper.formatDateTime,
    };
  }

  @Get('challenges')
  @UseGuards(AdminJwtGuard)
  @Render('challenges')
  async getChallenges(@Req() req: any, @Query() query: GetChallengesQueryDto) {
    const response = await this.viewsService.listChallengess(query);

    return {
      admin: req.user,
      items: response.items,
      meta: response.meta,
      filters: query,
      communityLabels: COMMUNITY_LABELS,
      currentPath: req.originalUrl,
    };
  }

  @Get('challenge/:challengeId')
  @UseGuards(AdminJwtGuard)
  @Render('challenge-details')
  async getChallengeDetails(
    @Req() req: any,
    @Param('challengeId', ParseIntPipe) challengeId: number,
  ) {
    const response = await this.viewsService.getSingleChallenge(challengeId);

    return {
      admin: req.user,
      challenge: response,
      tasks: response.tasks,
      communityLabels: COMMUNITY_LABELS,
      // challenge: response.challenge,

      // // optional, depending on what you return
      // tasks: (response.tasks || []).sort(
      //   (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
      // ),
      // participants: response.participants || [],
      // stats: response.stats || null,

      currentPath: req.originalUrl,
      formatDate: Helper.formatDateTime, // handy in EJS
    };
  }

  @Get('counsellings')
  @UseGuards(AdminJwtGuard)
  @Render('counselling')
  async getCounsellings(
    @Req() req: any,
    @Query() query: GetCounsellingsFilterDto,
  ) {
    const response = await this.viewsService.listCounselling(query);

    return {
      admin: req.user,
      items: response.items,
      meta: response.meta,
      filters: {
        q: query.q || '',
        mode: query.mode || '',
        // minPrice: query.minPrice ?? '',
        // maxPrice: query.maxPrice ?? '',
        isActive: query.isActive ?? '',
        isFeatured: query.isFeatured ?? '',
      },
      q: query.q || '',
      currentPath: req.originalUrl,
    };
  }

  @Get('counselling/:counsellingId/bookings')
  @UseGuards(AdminJwtGuard)
  @Render('bookings')
  async getCounsellingBookings(
    @Req() req: any,
    @Param('counsellingId', ParseIntPipe) counsellingId: number,
    @Query() query: GetCounsellingBookingsFilterDto,
  ) {
    // Expect viewsService to return:
    // { counselling, items, meta }
    const response = await this.viewsService.listCounsellingBookings(
      counsellingId,
      query,
    );

    return {
      admin: req.user,
      counselling: response.counselling, // the counselling offer
      items: response.items, // bookings array
      meta: response.meta, // pagination
      filters: query, // for keeping filter state in the UI
      currentPath: req.originalUrl,
    };
  }

  @Get('books')
  @UseGuards(AdminJwtGuard)
  @Render('books')
  async getBooks(@Req() req: any, @Query() query: AdminBooksQueryDto) {
    const response = await this.viewsService.listBooks(query);

    const data = response; // supports either wrapped or raw
    const page = Number(data?.page ?? query.page ?? 1);
    const pageSize = Number(data?.pageSize ?? query.pageSize ?? 20);

    const items = data?.items ?? [];
    const totalItems = Number(data?.totalItems ?? 0);
    const totalPages = Number(data?.totalPages ?? 1);

    return {
      admin: req.user,

      items,

      // match what your EJS pagination expects (same as your Events page)
      meta: {
        currentPage: page,
        itemsPerPage: pageSize,
        totalItems,
        totalPages,
      },

      // correct filters for Books page
      filters: {
        q: query.q || '',
        ownershipType: query.ownershipType || '',
        accessType: query.accessType || '',
        publishedOnly: query.publishedOnly ? true : false,
        orderBy: query.orderBy || 'createdAt',
        orderDir: query.orderDir || 'DESC',
      },

      q: query.q || '',
      currentPath: req.originalUrl,
    };
  }

  @Get('courses')
  @UseGuards(AdminJwtGuard)
  @Render('courses')
  async getCourses(@Req() req: any, @Query() query: AdminListCoursesQueryDto) {
    const response = await this.viewsService.listCourses(query);

    // supports either wrapped or raw, just like books
    const data = response;

    const page = Number((data as any)?.page ?? query.page ?? 1);
    const pageSize = Number((data as any)?.pageSize ?? query.pageSize ?? 20);

    const items = (data as any)?.items ?? [];
    const totalItems = Number(
      (data as any)?.totalItems ?? (data as any)?.meta?.totalItems ?? 0,
    );
    const totalPages = Number(
      (data as any)?.totalPages ??
        (data as any)?.meta?.totalPages ??
        Math.max(1, Math.ceil(totalItems / pageSize)),
    );

    return {
      admin: req.user,
      items,
      courseOptions: await this.adminCoursesService.courseOptions(),

      // match your EJS pagination structure
      meta: {
        currentPage: page,
        itemsPerPage: pageSize,
        totalItems,
        totalPages,
      },

      // keep filter state for the UI
      filters: {
        q: query.q || '',
        status: query.status || '',
        includeCounts: query.includeCounts ? true : false,
        orderBy: query.orderBy || 'createdAt',
        orderDir: query.orderDir || 'DESC',
      },

      q: query.q || '',
      currentPath: req.originalUrl,
    };
  }

  @Get('course/:courseId')
  @UseGuards(AdminJwtGuard)
  @Render('course-details')
  async getCourseDetails(
    @Req() req: any,
    @Param('courseId', ParseIntPipe) courseId: number,
  ) {
    const response = await this.viewsService.getCourseDetails(courseId);

    return {
      admin: req.user,
      course: response.course,
      lessons: (response.lessons || []).sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
      ),
      stats: response.stats,
      currentPath: req.originalUrl,
    };
  }

  @Get('nuggets')
  @UseGuards(AdminJwtGuard)
  @Render('nuggets')
  async getNuggets(@Req() req: any, @Query() query: NuggetSearchQueryDto) {
    const response = await this.viewsService.getAllNuggets(query);

    // supports either wrapped or raw, just like books
    const data = response;

    const page = Number((data as any)?.page ?? query.page ?? 1);
    const pageSize = Number((data as any)?.pageSize ?? query.pageSize ?? 20);

    const items = (data as any)?.items ?? [];
    const totalItems = Number(
      (data as any)?.totalItems ?? (data as any)?.meta?.totalItems ?? 0,
    );
    const totalPages = Number(
      (data as any)?.totalPages ??
        (data as any)?.meta?.totalPages ??
        Math.max(1, Math.ceil(totalItems / pageSize)),
    );

    return {
      admin: req.user,
      items,

      // match your EJS pagination structure
      meta: {
        currentPage: page,
        itemsPerPage: pageSize,
        totalItems,
        totalPages,
      },

      // keep filter state for the UI
      filters: {
        q: query.q || '',
        // status: query.status || '',
        // includeCounts: query.includeCounts ? true : false,
        // orderBy: query.orderBy || 'createdAt',
        // orderDir: query.orderDir || 'DESC',
      },

      q: query.q || '',
      currentPath: req.originalUrl,
    };
  }

  @Get('posts')
  @UseGuards(AdminJwtGuard)
  @Render('posts')
  async getPosts(@Req() req: any, @Query() query: any) {
    const response = await this.viewsService.listPosts(query);

    return {
      admin: req.user,
      items: response.items,
      stats: response.stats,
      meta: {
        currentPage: response.page,
        itemsPerPage: response.pageSize,
        totalItems: response.totalItems,
        totalPages: response.totalPages,
      },
      filters: {
        q: query.q || '',
        status: query.status || 'all',
        community: query.community || '',
      },
      q: query.q || '',
      currentPath: req.originalUrl,
    };
  }

  @Post('posts/:postId/deactivate')
  @UseGuards(AdminJwtGuard)
  async deactivatePost(
    @Param('postId', ParseIntPipe) postId: number,
    @Body('redirectTo') redirectTo: string,
    @Res() res: Response,
  ) {
    await this.viewsService.setPostActiveStatus(postId, false);
    return res.redirect(redirectTo || '/admin-views/posts');
  }

  @Post('posts/:postId/activate')
  @UseGuards(AdminJwtGuard)
  async activatePost(
    @Param('postId', ParseIntPipe) postId: number,
    @Body('redirectTo') redirectTo: string,
    @Res() res: Response,
  ) {
    await this.viewsService.setPostActiveStatus(postId, true);
    return res.redirect(redirectTo || '/admin-views/posts');
  }

  @Get('logout')
  @UseGuards(AdminJwtGuard)
  logout(@Res() res: Response) {
    res.clearCookie('admin_token');
    return res.redirect('/admin-views/login');
  }
}
