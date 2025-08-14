import { createServer, IncomingMessage } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { MEMBER_SCHEMA, TASK_SCHEMA } from "./database.ts";

// Default
const SERVER_PORT = 3000;
const SERVER_HOST = "0.0.0.0";
const DB_FILE = "microapp.db";

// Docker
process.on("SIGINT", () => console.log("exit") as any || process.exit());

/* -------------------- Shared -------------------- */
export abstract class Mocker {    
    public static generateMember(): Member {
        let firstName = Random.pick(Mocker.FIRST_NAME);
        firstName = firstName.at(0)?.toLocaleUpperCase() + firstName.substring(1).toLocaleLowerCase();
        const lastName =  Random.pick(Mocker.LAST_NAME).toLocaleUpperCase();
        const email = `${lastName}.${firstName}@mail.com`.toLocaleLowerCase();
        const picture = `https://randomuser.me/api/portraits/${Random.pick(['men','women'])}/${Random.between(1, 99)}.jpg`;
        return new Member({ email, firstName, lastName, picture });
        
    }
    public static *generateMembers(size = 5): Generator<Member> {
        if(size <= 0) return;
        yield Mocker.generateMember();
        yield* this.generateMembers(size -1);
    }

    public static *generateTasks(member: Member, size = Random.between(1, 5)): Generator<Task> {
        if(size <= 0) return;
        const msweek = 1000 * 60 * 60 * 24 * 7;
        const title = Random.sentence();
        const detail = Random.pick([null, Random.paragrapth()]);
        const createdAt = new Date(Random.between(Date.now() - msweek, Date.now() + msweek));
        yield new Task(member, { title, createdAt, detail });
        yield* this.generateTasks(member, size -1);
    }

    private static LAST_NAME = ["SMITH", "JOHNSON", "WILLIAMS", "BROWN", "JONES", "GARCIA", "MILLER", "DAVIS", "RODRIGUEZ", "MARTINEZ", "HERNANDEZ", "LOPEZ", "GONZALEZ", "WILSON", "ANDERSON", "THOMAS", "TAYLOR", "MOORE", "JACKSON", "MARTIN", "LEE", "PEREZ", "THOMPSON", "WHITE", "HARRIS" ];
    private static FIRST_NAME = ["Mary", "Patricia", "Jennifer", "Linda", "Elizabeth", "Barbara", "Susan", "Jessica", "Karen", "Sarah", "Lisa", "Nancy", "Sandra", "Ashley", "Emily", "Kimberly", "Betty", "Margaret", "Donna", "Michelle", "Carol", "Amanda", "Melissa", "Deborah", "Stephanie", "James", "Michael", "John", "Robert", "David", "William", "Richard", "Joseph", "Thomas", "Christopher", "Charles", "Daniel", "Matthew", "Anthony", "Mark", "Steven", "Donald", "Andrew", "Joshua", "Paul", "Kenneth", "Kevin", "Brian", "Timothy", "Ronald"];
}

export class Registry<A, B> {
    private readonly map = new Map<A, Array<B>>();
    public has(key: A): boolean {
        return this.map.has(key);
    }
    public get(key: A): B|null {
        return this.map.get(key)?.at(0) ?? null;
    }
    public getAll(key: A): Array<B> {
        return this.map.get(key) || [];
    }
    public set(key: A, value: Array<B>): void {
        this.map.set(key, value);
    }
    public append(key: A, value: B): void {
        if(!this.map.has(key)) this.map.set(key, [value]);
        else this.map.get(key)?.push(value);
    }
    public delete(key: A): void {
        this.map.delete(key);
    }
    public clear(): void {
        this.map.clear();
    }
}

export class Random { 
    public static pick<T>(list: Array<T>): T {
        return list[Math.floor(Math.random() * list.length)];
    }

    public static between(start: number, end: number): number {
        return Math.floor(Math.random() * (end - start +1)) + start;
    }

    public static paragrapth(size = Random.between(3, 10)): string {
        const paragraph = new Array<string>();
        while(paragraph.length < size) paragraph.push(Random.sentence());
        return paragraph.join(" ");
    }

    public static sentence(size = Random.between(3, 10)): string {
        const words = new Array<string>();
        while(words.length < size) words.push(Random.pick(Random.WORDS));
        let sentence = words.join(" ");
        return sentence.at(0)?.toLocaleUpperCase() + sentence.substring(1) + ".";
    }

    public static generateChars(size = 17) {
        const alphabet = "abcdefghijklmnopqrstuvwxyz";
        const numbers = "0123456789"
        const chars = alphabet + alphabet.toUpperCase() + numbers;
        let token = ""
        while(token.length < size) token += chars[Math.floor(Math.random() * chars.length)];
        return token;
    }


    private static WORDS = [ "ad", "adipisicing", "aliqua", "aliquip", "amet", "anim", "aute", "cillum", "commodo", "consectetur", "consequat", "culpa", "cupidatat", "deserunt", "do", "dolor", "dolore", "duis", "ea", "eiusmod", "elit", "enim", "esse", "est", "et", "eu", "ex", "excepteur", "exercitation", "fugiat", "id", "in", "incididunt", "ipsum", "irure", "labore", "laboris", "laborum", "Lorem", "magna", "minim", "mollit", "nisi", "non", "nostrud", "nulla", "occaecat", "officia", "pariatur", "proident", "qui", "quis", "reprehenderit", "sint", "sit", "sunt", "tempor", "ullamco", "ut", "velit", "veniam", "voluptate" ];
}

export class Utils {
    public static dateFormater = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" });
    public static dateFrom(date: any): Date|null {
        if(typeof date == "string") date = new Date(date);
        if(typeof date == "number") date = new Date(date);
        if(date instanceof Date) return isNaN(date.getTime()) ? null : date
        return date;
    }
    public static parseArgv(...args: Array<string>): Registry<string, string> {
        args = args.slice(2);
        const key = args.join("|");
        if(Utils.parseArgv[key] != undefined) return Utils.parseArgv[key];
        return Utils.parseArgv[key] = args.reduce<[string, Registry<string, string>]>(([current, params], x) => {
            if(!/^-/.test(x)) params.append(current, x);
            else params.set((current = x.replace(/^--|^-/, "")), []);
            return [current, params];
        }, ["_", new Registry<string, string>()])[1];
    }
    public static ucFirst(str: string): string  {
        if(str.length == 0) return str
        return str.at(0)?.toLocaleUpperCase() + str.substring(1);
    }
    public static toSnakeCase(str: string): string { 
        return str.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
    }
    public static toCamelCase(str: string): string { 
        return str
            .toLowerCase()
            .replace(/[-_\s]+(.)?/g, (_, char) => (char ? char.toUpperCase() : ''));
    }
    private static updateDataShape<T extends null|undefined|boolean|bigint|number|string|object|Record<string,any>|Array<any>>(
        data: T, 
        reduce: (key: string, value: T) => object): T {
        if(data == null || data == undefined) return data;
        else if(["boolean","bigint","number","string"].includes(typeof data)) return data;
        else if(Array.isArray(data)) return data.map(x => this.dataToSnakeCase(x)) as T;
        else if(typeof data == "object") 
            return Array.from(Object.entries(data)).reduce((acc, [key, value]) => ({ ...(acc as any), ...reduce(key, value)}), {} as T);
        else throw new TypeError("Unexpected type");
    }
    public static dataToSnakeCase<T extends null|undefined|boolean|bigint|number|string|object|Record<string,any>|Array<any>>(data: T): T {
        return Utils.updateDataShape(data, (key, value) =>  ({ [Utils.toSnakeCase(key)]: Utils.dataToSnakeCase(value)} ));
    }
    public static dataToCamelCase<T extends null|undefined|boolean|bigint|number|string|object|Record<string,any>|Array<any>>(data: T): T {
        return Utils.updateDataShape(data, (key, value) =>  ({ [Utils.toCamelCase(key)]: Utils.dataToSnakeCase(value)} ));
    }
}
/* ------------------------------------------------ */

/* -------------------- Models -------------------- */
export type MemberOptions = { 
    memberId?: string, 
    email: string, 
    firstName?: string|null,  
    lastName?: string|null,  
    picture?: string|null 
}
export class Member {
    public memberId: string
    public email: string
    public firstName: string | null
    public lastName: string | null
    public picture: string | null
    constructor(options: MemberOptions = {} as MemberOptions) {
        const { memberId, email, firstName, lastName, picture } = options;
        if(typeof email != "string") throw new TypeError("Email should be a string");
        this.email = email;
        this.memberId = memberId ?? Random.generateChars(17);
        this.firstName = firstName ?? null;
        this.lastName = lastName ?? null;
        this.picture = picture ?? null;
    }
    public static concat(member: Member, partial: Partial<Member>): Member {
        const { 
            memberId = member.memberId, 
            email = member.email, 
            firstName = member.firstName, 
            lastName = member.lastName, 
            picture = member.picture } = partial;
        return new Member({ memberId, email, firstName, lastName, picture });
    }
}

export type TaskOptions = { 
    taskId?: string, 
    title: string, 
    detail?: string|null, 
    createdAt?: Date, 
    completedAt?: Date|null 
}
export class Task { 
    public taskId: string
    public memberId: string
    public title: string
    public detail: string | null
    public createdAt: Date
    public completedAt: Date | null

    constructor(memberOrMemberId: string, options: TaskOptions)
    constructor(memberOrMemberId: Member, options: TaskOptions)
    constructor(memberOrMemberId: Member | string, options: TaskOptions = {} as TaskOptions) {
            const { taskId, title, detail, createdAt, completedAt } = options;
            if(typeof title != "string") throw new TypeError("Title should be a string");
            this.memberId = memberOrMemberId instanceof Member ? memberOrMemberId.memberId : memberOrMemberId;
            this.title = title;
            this.taskId = taskId ?? Random.generateChars(17);
            this.detail = detail ?? null;
            this.createdAt = createdAt ?? new Date();
            this.completedAt = completedAt ?? null;
        }

    public static concat(task: Task, data: Partial<Task>): Task {
        throw new Error("Not implemented");
    }
}
/* ------------------------------------------------ */


/* ------------------- Adapters ------------------- */
export type DBRecordValue = string | number | bigint | NodeJS.ArrayBufferView<ArrayBufferLike> | null
export type DBRecord = Record<string, DBRecordValue>
export type DBRecords = Array<DBRecord>

export abstract class Persistence {
    protected abstract query(sql: string): Promise<DBRecords> 
    protected abstract query(sql: string, params: DBRecord | Array<DBRecordValue>): Promise<DBRecords> 
    
    protected abstract exec(sql: string): Promise<void>
    protected abstract exec(sql: string, params: DBRecord | Array<DBRecordValue>): Promise<void>

    protected abstract stream(sql: string): AsyncIterable<DBRecord> 
    protected abstract stream(sql: string, params: DBRecord | Array<DBRecordValue>): AsyncIterable<DBRecord>
}

export class SQLitePersistence extends Persistence {
    private readonly dbfile: string;
    private instance: DatabaseSync|null = null;

    public constructor(dbname: string) {
        super();
        this.dbfile = dbname;
    }

    private get db(): DatabaseSync {
        if(this.instance && this.instance.isOpen) return this.instance;
        return (this.instance = new DatabaseSync(this.dbfile));
    }

    protected override async query(sql: string, params?: DBRecord | Array<DBRecordValue>): Promise<DBRecords> {
        const prepared = this.db.prepare(sql);
        if(Array.isArray(params)) return prepared.all(...params);
        else if(params == undefined) return prepared.all();
        else return prepared.all(params);
    }

    protected override async exec(sql: string, params?: DBRecord | Array<DBRecordValue>): Promise<void> {
        const prepared = this.db.prepare(sql);
        if(Array.isArray(params)) prepared.run(...params);
        else if(params == undefined) prepared.run();
        else prepared.run(params);
    }

    protected override async *stream(sql: string, params?: DBRecord | Array<DBRecordValue>): AsyncIterable<DBRecord> {
        const prepared = this.db.prepare(sql);
        let iterator: Iterable<DBRecord>;
        if(Array.isArray(params)) iterator = prepared.iterate(...params);
        else if(params == undefined) iterator =  prepared.iterate();
        else iterator = prepared.iterate(params);
        for(const i of iterator) yield i;
    }
    
    public static async rm(dbfile: string) {
        try {
            const [fs, path] = await Promise.all([import("node:fs/promises"), import("node:path")]);
            await fs.unlink(path.resolve(dbfile));
        } catch(_) { /* On s'en tape */ }
    }

    public static getInstanceOf(dbname: string) {
        const instance = new SQLitePersistence(dbname);
        return { 
            query: instance.query.bind(instance) as Persistence["query"],
            exec: instance.exec.bind(instance) as Persistence["exec"],
            stream: instance.stream.bind(instance) as Persistence["stream"],
        }
    }
}
/* ------------------------------------------------ */


/* ----------------- Repositories ----------------- */
export type GetMemberOptions = { offset: number, limit: number }
export class MembersRepository extends SQLitePersistence {
    private fromRecord(record: DBRecord): Member { 
        const { member_id: memberId, email, first_name: firstName,  last_name: lastName,  picture } = record;
        return new Member({ memberId, email, firstName, lastName, picture } as MemberOptions);
    }
    public constructor(dbfile: string) {
        super(dbfile);
    }
    public async getMemberById(memberId: string): Promise<Member|null> {
        const [record = null] = await this.query("select * from members where member_id = ?;", [memberId]);
        return record == null ? null : this.fromRecord(record);
    }
    public async getMembers(options: GetMemberOptions): Promise<[number, Array<Member>]> {
        const { offset, limit } = options;
        const records = await this.query("select * from members limit ? offset ?;", [limit, offset]);
        const [{ count = 0 }] = await this.query("select count(*) as count from members;");
        return [count as number, records.map((record) => this.fromRecord(record))];
    }
    public async upsertMember(member: Member): Promise<void> {
        const query = `
            insert into members (member_id, email, first_name, last_name, picture) 
                values ($memberId, $email, $firstName, $lastName, $picture)
                on conflict (member_id) do update 
                    set email = $email, 
                        first_name = $firstName, 
                        last_name = $lastName, 
                        picture = $picture;`;
        const bindings = { 
            $memberId:  member.memberId, 
            $email:     member.email,
            $firstName: member.firstName, 
            $lastName:  member.lastName, 
            $picture:   member.picture };
        await this.exec(query, bindings);
    }
}

export enum TaskState { 
    COMPLETED = "completed",
    UNCOMPLETED = "uncompleted"
}
export type GetTasksOfOptions = { 
    before: Date, 
    after: Date, 
    members: Array<string> | null, 
    state: TaskState|null 
}
export class TasksRepository extends SQLitePersistence {
    private fromRecord(record: DBRecord): Task { 
        const { task_id: taskId, member_id: memberId, title, detail, created_at: createdAt, completed_at: completedAt, _title } = record;
        return new Task(memberId as string, { taskId, title, detail, createdAt, completedAt } as any as TaskOptions);
    }
    
    public constructor(dbfile: string) {
        super(dbfile);
    }

    public async *getTaskOf(memberId: string) { 
        const query = `select * from tasks where member_id = ?`;
        console.log(query, memberId)
        for await (const record of this.stream(query, [memberId])) yield this.fromRecord(record);
    }
    public async *getTasks(options: GetTasksOfOptions) {
        const { before, after, members, state } = options;
        let bindings = [Utils.dateFormater.format(after), Utils.dateFormater.format(before)]
          , query = "select * from tasks where created_at between ? and ? ";
        if(state == "completed") query += "and completed_at is not null ";
        if(state == "uncompleted") query += "and completed_at is null ";
        if(Array.isArray(members)) {
            query += `and menber_id in (${members.map(x => "?").join(",")})`
            bindings.push(...members);
        }
        for await (const task of this.stream(query, bindings)) yield this.fromRecord(task);
    }
    public async getTaskById(taskId: string): Promise<Task | null> {
        const [record = null] = await this.query("select * from tasks where task_id = ?", [taskId]);
        return record == null ? null : this.fromRecord(record);
    }
    public async upsertTask(task: Task) {
        const query = `
            insert into tasks (task_id, member_id, title, detail, created_at, completed_at)
                values ($taskId, $memberId, $title, $detail, $createdAt, null)
                on conflict (task_id) do update
                    set title = $title,
                        detail = $detail,
                        completed_at = $completedAt;`
        const bindings = {
            $taskId: task.taskId, 
            $memberId: task.memberId, 
            $title: task.title, 
            $detail: task.detail,
            $createdAt: Utils.dateFormater.format(task.createdAt) ,
        };
        await this.query(query, bindings);
    }
} 
/* ------------------------------------------------ */

/* --------------------- DTO ---------------------- */
class ValidationError extends Error { 
    public readonly errors: { [key:string]: Array<string> } = {}
    public constructor() {
        super();
    }
    public isNotEmpty(): boolean {
        return !this.isEmpty();
    }
    public isEmpty(): boolean {
        return Object.keys(this.errors).length == 0;
    }
    public append(key: string, error: string): this {
        if(key in this.errors && Array.isArray(this.errors[key])) this.errors[key].push(error);
        else this.errors[key] = [error];
        return this;
    }
}

class MemberDTO { 

    public static getMembersDTO(data: any): GetMemberOptions {
        const errors = new ValidationError();
        let { limit, offset } = data;
        limit = Number(limit == null ? 100 : limit);
        offset = Number(offset == null ? 0 : 0);
        if(isNaN(limit)) errors.append("limit", "Should be a number");
        if(isNaN(limit)) errors.append("offset", "Should be a number");
        if(errors.isNotEmpty()) throw new ValidationError();
        return { limit, offset }; 
    }
    public static createMemberDTO(data: any): MemberData {
        const [errors, { email, firstName = null, lastName = null, picture = null }] = MemberDTO.checkMemberInfos(new ValidationError(), data);
        if(email == undefined || email == null) errors.append("email", "Should be required");
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.append("email", "Should be match with ^[^\\s@]+@[^\\s@]+\.[^\\s@]+$");
        if(errors.isNotEmpty()) throw new ValidationError();
        return { email, firstName, lastName, picture }; 
    }
    public static editMemberDTO(memberId: any, data: any): [string, MemberData] {
        const [errors, { firstName = null, lastName = null, picture = null }] = MemberDTO.checkMemberInfos(new ValidationError(), data);
        if(memberId == undefined || memberId == null) errors.append("member", "Should be required");
        if(typeof memberId != "string") errors.append("member", "Should be a string");
        if(errors.isNotEmpty()) throw errors;
        return [memberId, { firstName, lastName, picture } as MemberData];
    }

    private static checkMemberInfos(errors: ValidationError, data: any): [ValidationError, any] {
        let { firstName = null, lastName = null, picture = null } = data;
        if(firstName != null && typeof firstName != "string") errors.append("firstName", "Should be a string");
        if(lastName != null && typeof lastName != "string") errors.append("lastName", "Should be a string");
        if(picture != null && typeof picture != "string") errors.append("picture", "Should be a string");
        if(typeof picture == "string" && !/^http:\/\/|^https:\/\//.test(picture)) errors.append("picture", "Should be start with http:// or https://");
        return [errors, data];
    }
}

class TaskDTO {
    
    public static getTasksDTO(data: any): GetTasksOfOptions {
        const errors = new ValidationError();
        let { before, after, state = null, members = null } = data;
        before = Utils.dateFrom(before || new Date());
        after = Utils.dateFrom(after || new Date());
        if(before == null) errors.append("before", "Should be a Date");
        if(after == null) errors.append("after", "Should be a Date");
        if(state != null && ![TaskState.COMPLETED, TaskState.UNCOMPLETED].includes(state)) errors.append("state", `Should be ${TaskState.COMPLETED} or ${TaskState.UNCOMPLETED}`);
        if(members != null && !Array.isArray(members)) errors.append("members","Should be a list");
        if(Array.isArray(members)) {
            if(members.some((x) => typeof x != "string")) errors.append("members", "Should be a list of string");
            if(members.length == 0) members = null;
        }
        if(errors.isNotEmpty()) throw errors;
        return { before, after, state, members };
    }
    public static createTasksDTO(data: any): TaskData { 
        const errors = new ValidationError();
        let { member: _memberId, memberId = undefined, title, detail = null } = data;
        if(memberId == undefined && _memberId != undefined) memberId = _memberId; // accept member and memberId as memberId
        if(typeof memberId != "string") errors.append("member", "Should be a string");
        if(typeof title != "string") errors.append("title", "Should be a string");
        if(detail != null && typeof title != "string") errors.append("detail", "Should be a string");
        if(errors.isNotEmpty()) throw errors;
        return { memberId, title, detail, completedAt: null };
    }
    public static editTasksDTO(taskId: any, data: any): [string, TaskData]  {
        let errors = new ValidationError();
        let { completedAt = null } = data;
        try { 
            data = TaskDTO.createTasksDTO(data);
        } catch(e) {
            if(!(e instanceof ValidationError)) throw e;
            errors = e;
        }
        
        if(completedAt != null) {
            completedAt = Utils.dateFrom(completedAt);
            if(completedAt == null) errors.append("completedAt", "Should be a Date");
        }

        if(taskId == undefined || taskId == null) errors.append("task", "Should be required");
        if(typeof taskId != "string") errors.append("task", "Should be a string");
        if(errors.isNotEmpty()) throw errors;
        return [taskId, data];
    }
}
/* ------------------------------------------------ */

/* ----------------- Application ------------------ */
/*                  Business logic                  */
type MemberData = {
    email: string, 
    firstName: string|null,  
    lastName: string|null,  
    picture: string|null
}
type TaskData = {
    memberId: string,
    title: string,
    detail: string|null,
    completedAt: Date|null
}

class AppError extends Error { }
class MemberNotFound extends AppError { }
class TaskNotFound extends AppError { }
class AppService {
    private readonly membersRepository: MembersRepository;
    private readonly tasksRepository: TasksRepository;
    public constructor({ membersRepository,  tasksRepository }) { 
        this.membersRepository = membersRepository;
        this.tasksRepository = tasksRepository;
    }

    public getTasks(options: GetTasksOfOptions) {
        return this.tasksRepository.getTasks(options);
    }

    public getMembers(options: GetMemberOptions) {
        return this.membersRepository.getMembers(options);
    }

    public getTasksOf(memberId: string) {
        const exists = this.membersRepository.getMemberById(memberId);
        if(exists == null) throw new MemberNotFound();
        return this.tasksRepository.getTaskOf(memberId);
    }

    public getTaskById(taskId: string) {
        const result = this.tasksRepository.getTaskById(taskId);
        if(result == null) throw new TaskNotFound();
        return result;
    }

    public async editMember(data: MemberData): Promise<Member>
    public async editMember(memberId: string|null, data: MemberData): Promise<Member>
    public async editMember(memberIdOrData: string|MemberData|null, data?: MemberData): Promise<Member> { 
        if(memberIdOrData == null) throw new MemberNotFound();
        if(typeof memberIdOrData == "string") {
            const member = await this.membersRepository.getMemberById(memberIdOrData);
            if(member == null) throw new MemberNotFound();
            await this.membersRepository.upsertMember(Member.concat(member, data as any));
            return member;    
        } else {
            const member = new Member(memberIdOrData as any);
            await this.membersRepository.upsertMember(member);
            return member;
        }
    }

    public async editTask(data: TaskData): Promise<Task>  
    public async editTask(taskId: string|null,  data: TaskData): Promise<Task>  
    public async editTask(taskIdOrData: string|TaskData|null, data?: TaskData): Promise<Task> { 
        if(taskIdOrData == null) throw new TaskNotFound();
        if(typeof taskIdOrData == "string" && data != undefined) { 
            const { memberId,  ...rest } = data;
            const task = new Task(memberId, { taskId: taskIdOrData, ...rest });
            await this.tasksRepository.upsertTask(task);
            return task;   
        } else {
            const { memberId,  ...rest } =  taskIdOrData as any;
            const task = new Task(memberId, rest);
            await this.tasksRepository.upsertTask(task);
            return task;   
        }

    }
}


/* ----------------- Wrapper ------------------ */
abstract class HttpError extends Error { }
class ContentNotAcceptable extends HttpError { }
class RequestEntityTooLarge extends HttpError { }

/** Simple JSON Body parser */
function getBody(request: IncomingMessage, maxsize = 2 * 1024 * 1024): Promise<any> {
    const length = request.headers["content-length"];
    const type = request.headers["content-type"];
    if(type == undefined || !/^application\/json/.test(type)) return Promise.reject(new ContentNotAcceptable()); 
    if(length == undefined || Number(type) > maxsize) return Promise.reject(new RequestEntityTooLarge());
    return new Promise((res) => {
        let buffer = ""
        request.on("readable", () => {
            let chuck;
            while((chuck = request.read()) != null) buffer += chuck;
        });
        request.on("end", () => res(JSON.parse(buffer)));
    });
}

function handleError(error: any) { 
    let status = 500, message = "Internal server error";
    if(error instanceof ContentNotAcceptable) { 
        status = 406;
        message = "Content not acceptable";
    } else if(error instanceof RequestEntityTooLarge) { 
        status = 413;
        message = "Request Entity Too Large";
    } else if(error instanceof ValidationError) { 
        status = 400;
        message = { errors: error.errors } as any;
    } else if(error instanceof MemberNotFound) { 
        status = 404;
        message = "Member not found";
    } else if(error instanceof TaskNotFound) { 
        status = 404;
        message = "Task not found";
    } else console.log(error);
    return { status, message };
}

export type AppConfigRaw = { serverPort: number, serverHost: string, dbFile: string }
export class AppConfig { 
    private static instance: AppConfig; 
    public readonly serverPort: number 
    public readonly serverHost: string 
    public readonly dbFile: string
    public constructor(confRaw: AppConfigRaw) {
        if(AppConfig.instance instanceof AppConfig) return AppConfig.instance;
        this.serverHost = confRaw.serverHost;
        this.serverPort = confRaw.serverPort;
        this.dbFile = confRaw.dbFile;
        return AppConfig.instance = this;
    }
    public static fromRegistry(reg: Registry<string, string>): AppConfig { 
        return new AppConfig({
            serverHost: reg.get("server-host") ?? SERVER_HOST,
            serverPort: Number(reg.get("server-port") ?? SERVER_PORT),
            dbFile: reg.get("db-file") ?? DB_FILE,
        });
    }
    public static fromArgv(): AppConfig {
        return AppConfig.fromRegistry(Utils.parseArgv(...process.argv));
    }
    public static get<T extends keyof AppConfig>(key: T): AppConfig[T]|null {
        return AppConfig.instance[key] || null;
    }  
};

export async function bootstrap(config: AppConfig = AppConfig.fromArgv()) {
    const params = Utils.parseArgv(...process.argv);
    const { serverPort, serverHost, dbFile } = config;
    const server = createServer();
    const membersRepository = new MembersRepository(dbFile); 
    const tasksRepository = new TasksRepository(dbFile);
    server.on("request",  async (request, response) => {
        const service = new AppService({ membersRepository, tasksRepository });
        const url = new URL(`http://${process.env.HOST ?? "localhost"}${request.url}`);
        response.setHeader("x-powered-by", "micropapp");
        response.setHeader("access-control-allow-origin", "*");
        response.setHeader("access-control-allow-credentials", "true");
        response.setHeader("access-control-allow-headers", "content-type, content-length, authorization");
        response.setHeader("access-control-allow-methods", "GET, POST, PUT, PATCH, DELETE");
        response.setHeader("content-type", "application/json");
        response.statusCode = 404;

        let timeStart = new Date(), timeEnd: Date;
        let body: Record<string, any> = { message: "Not found" };

        try {
            if(/^\/api\/member\/?$/.test(url.pathname)) {
                if(request.method == "GET") {
                    const dto = MemberDTO.getMembersDTO({ 
                        limit: url.searchParams.get("limit"), 
                        offset: url.searchParams.get("offset") 
                    }); 
                    const [count, data] = await service.getMembers(dto);
                    response.statusCode = 200;
                    body = { count, data };
                }
                if(request.method == "POST") {
                    const dto = MemberDTO.createMemberDTO(await getBody(request, 1))
                    response.statusCode = 201;
                    body = { data: await service.editMember(dto) };
                }
                if(request.method == "PUT") {
                    const [memberId, data] = MemberDTO.editMemberDTO(
                        url.searchParams.get("member"), 
                        await getBody(request, 1))
                    await service.editMember(memberId, data);
                    response.statusCode = 204;
                    body = { };
                }
            } else if(/^\/api\/member\/(.*)\/task\/?$/.test(url.pathname)) {
                const [,,,memberId] = url.pathname.split("/");
                if(request.method == "GET") { 
                    const data = new Array<Task>();
                    for await (const task of service.getTasksOf(memberId)) data.push(task);
                    response.statusCode = 200;
                    body = { data };
                }
            } else if(/^\/api\/task\/?$/.test(url.pathname)) { 
                if(request.method == "GET") {
                    const dto = TaskDTO.getTasksDTO({
                        before: url.searchParams.get("before"),
                        after: url.searchParams.get("after"),
                        state: url.searchParams.get("state"),
                        members: url.searchParams.getAll("member")
                    });
                    const data = new Array<any>();
                    for await (const task of service.getTasks(dto)) data.push(task);
                    response.statusCode = 200;
                    body = { data };
                }
                if(request.method == "POST") {
                    const dto = TaskDTO.createTasksDTO({
                        member: url.searchParams.get("member"),
                        ...await getBody(request, 1)
                    });
                    response.statusCode = 201;
                    body = { data: await service.editTask(dto) };
                }
                if(request.method == "PUT") {
                    const [taskId, data] = TaskDTO.editTasksDTO(
                        url.searchParams.get("task"), 
                        await getBody(request, 1));
                    await service.editTask(taskId, data);
                    response.statusCode = 204;
                    body = { };
                }
            } else if(/^\/api\/task\/(.*)\/?/.test(url.pathname)) {
                const [,,,taskId] = url.pathname.split("/");
                if(request.method == "GET") {
                    response.statusCode = 200;
                    body = { data: await service.getTaskById(taskId) };
                }
            }
        } catch(error) { 
            const { status, message } = handleError(error);
            response.statusCode = status;
            body = { status, message };
        }
    
        if(url.searchParams.get("format") == "snakecase") body = Utils.dataToSnakeCase(body);
        timeEnd = new Date();
        body.timestamp = timeEnd.getMilliseconds() - timeStart.getMilliseconds();
        response.end(JSON.stringify(body));         
    });
    
    server.on("listening", () => {
        console.log(`DB used ${config.dbFile}`);
        console.log(`Server started http://${config.serverHost}:${config.serverPort}`);
    });
    return () => params.has("start") && server.listen(serverPort, serverHost);
}

await bootstrap()
    .then(async (start) => {
        process.stdout.write("\x1Bc");
        if(Utils.parseArgv(...process.argv).has("fake-data")) {
            console.log("Setup fake data");
            const dbfile = AppConfig.get("dbFile")!;
            await SQLitePersistence.rm(dbfile);
            const persist = SQLitePersistence.getInstanceOf(dbfile);
            const membersRepository = new MembersRepository(dbfile);
            const tasksRepository = new TasksRepository(dbfile);
            await SQLitePersistence.rm(dbfile);
            await persist.exec(MEMBER_SCHEMA);
            await persist.exec(TASK_SCHEMA);
            
            let tasks = new Array<Task>();
            for await (const member of Mocker.generateMembers(12)) {
                tasks.push(...Mocker.generateTasks(member, Random.between(2, 8)));
                await membersRepository.upsertMember(member);
            }
            for (const task of tasks) await tasksRepository.upsertTask(task);
        }
        start();
    })
    .catch(console.error);
