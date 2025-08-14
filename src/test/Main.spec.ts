import assert from "node:assert";
import { after, before, describe, test } from "node:test";
import { spawn } from "node:child_process";
import { MembersRepository, TasksRepository, SQLitePersistence, Random, Mocker, Task, Utils } from "../Main.ts";
import { MEMBER_SCHEMA, TASK_SCHEMA } from "../database.ts";

const SERVER_PORT = "3001"
const DB_FILE = "microapp.test.db";
const persist = SQLitePersistence.getInstanceOf(DB_FILE);
const membersRepository = new MembersRepository(DB_FILE);
const tasksRepository = new TasksRepository(DB_FILE);

describe("Test api", async () => {    
    await SQLitePersistence.rm(DB_FILE);
    await persist.exec(MEMBER_SCHEMA);
    await persist.exec(TASK_SCHEMA);

    let tasks = new Array<Task>();
    for await (const member of Mocker.generateMembers(12)) {
        tasks.push(...Mocker.generateTasks(member, Random.between(2, 8)));
        await membersRepository.upsertMember(member);
    }
    for (const task of tasks) await tasksRepository.upsertTask(task);

    const server = spawn(
        "node", 
        ["--experimental-transform-types", "src/Main.ts", "--db-file", DB_FILE, "--server-port", SERVER_PORT, "--start"],
        { stdio: ['inherit', 'inherit', 'inherit'] });

    before(() => new Promise<void>((res) => server.on("spawn", () => setTimeout(() => res(), 500))));
    after(() => server.kill());
    after(() => SQLitePersistence.rm(DB_FILE));

    const memberBaseURL = new URL(`http://0.0.0.0:${SERVER_PORT}/api/member`);
    const taskBaseURL = new URL(`http://0.0.0.0:${SERVER_PORT}/api/task`);
    test("[GET] /api/member", async () => { 
        await fetch(memberBaseURL, { method: "GET" })
            .then((res) => {
                assert(res.status == 200);
                return res.json();
            })
            .then(({ data, count, timestamp }) => {
                assert(Array.isArray(data));
                assert(typeof count == "number");
                assert(timestamp != undefined);
            });
    });
    test("[POST] /api/member", async () => {
        const member = Mocker.generateMember() as any;
        delete member.memberId;
        await fetch(memberBaseURL, 
                { 
                    method: "POST", 
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify(member)
                })
                .then((res) => {
                    assert(res.status == 201);
                    return res.json();
                })
                .then(({ data, timestamp }) => {
                    assert(data.memberId != undefined);
                    assert(data.email == member.email);
                    assert(timestamp != undefined);
                });
    });
    test("[PUT] /api/member", async () => {
        const _memberBaseURL = new URL(memberBaseURL);
        const member = Mocker.generateMember() as any;
        await membersRepository.upsertMember(member);
        _memberBaseURL.searchParams.set("member", member.memberId);
        delete member.memberId;
        member.firstName = null;
        member.lastName = null;
        let response = await (fetch(_memberBaseURL, 
                { 
                    method: "PUT", 
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify(member)
                }) as Promise<any>);
        assert(response.status == 204);
        response = await fetch(memberBaseURL, { method: "GET" })
        const { data } = await response.json();
        const predicate = (x) => x.firstName == null && x.lastName == null && x.email == member.email;
        assert(data.some(predicate));

    });
    test("[GET] /api/member/{member_id}/task", async () => {
        const [,[member]] = await membersRepository.getMembers({offset: 0, limit: 100});
        const _memberBaseURL = new URL(memberBaseURL);
        _memberBaseURL.pathname = _memberBaseURL.pathname + `/${member.memberId}/task`;
        const response = await fetch(taskBaseURL, { method: "GET" });
        assert(response.status == 200);
        const { data, timestamp } = await response.json();
        assert(Array.isArray(data));
        assert(typeof timestamp == "number");
    });

    test("[GET] /api/task", async () => { 
        const response = await fetch(taskBaseURL, { method: "GET" });
        assert(response.status == 200);
        const { data, timestamp } = await response.json();
        assert(Array.isArray(data));
        assert(typeof timestamp == "number");
    });
    test("[POST] /api/task", async () => { 
        const [,[member]] = await membersRepository.getMembers({offset: 0, limit: 100});
        let _taskBaseURL = new URL(taskBaseURL);
        _taskBaseURL.searchParams.append("member", member.memberId);
        const response = await fetch(_taskBaseURL, 
            { 
                method: "POST", 
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ title: "Awesome" })
            });
        assert(response.status == 201);
        const { data, timestamp } = await response.json();
        assert(data.taskId != undefined);
        assert(typeof timestamp == "number");
    });
    test("[PUT] /api/task", async () => {
        let _taskBaseURL = new URL(taskBaseURL);
        _taskBaseURL.searchParams.append("before", Utils.dateFormater.format(new Date()));
        _taskBaseURL.searchParams.append("after", "2000-01-01");
        let response = await fetch(_taskBaseURL, { method: "GET" });
        let { data: [task] } = await response.json();
        _taskBaseURL = new URL(taskBaseURL);
        _taskBaseURL.searchParams.append("task", task.taskId);
        
        const { detail, completedAt, memberId } = task;
        response = await fetch(_taskBaseURL, 
            { 
                method: "PUT", 
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ title: "Awesome", detail, completedAt, memberId })
            });
        assert(response.status == 204);
        _taskBaseURL = new URL(taskBaseURL);
        task = await tasksRepository.getTaskById(task.taskId);
        assert(task.title == "Awesome");
    });
    test("[GET] /api/task/{task_id}", async () => {
        const _taskBaseURL = new URL(taskBaseURL);
        _taskBaseURL.searchParams.append("before", Utils.dateFormater.format(new Date()));
        _taskBaseURL.searchParams.append("after", "2000-01-01");
        let response = await (fetch(_taskBaseURL, { method: "GET" }) as Promise<any>);
        const { data: [task] } = await response.json();
        _taskBaseURL.pathname = _taskBaseURL.pathname + `/${task.taskId}`;
        response = await fetch(_taskBaseURL, { method: "GET" })
        assert(response.status == 200);
        const { data: _task } = await response.json();
        assert(task.taskId == _task.taskId);
    });
});
