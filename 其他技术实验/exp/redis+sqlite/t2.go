package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	_ "modernc.org/sqlite"
)

func transfer(ctx context.Context, db *sql.DB, fromID, toID, amount int) error {
	amt := amount
	from := fromID
	to := toID
	if amt <= 0 || from == to {
		return errors.New("invalid transfer")
	}
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	res, err := tx.ExecContext(ctx, `UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?`, amt, from, amt)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return errors.New("余额不足或转出方不存在")
	}

	res, err = tx.ExecContext(ctx, `UPDATE accounts SET balance = balance + ? WHERE id = ?`, amt, to)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return errors.New("收款方不存在")
	}

	if _, err = tx.ExecContext(ctx, `INSERT INTO ledger(from_id, to_id, amount) VALUES(?, ?, ?)`, from, to, amt); err != nil {
		return err
	}
	return tx.Commit()
}
func checkBalance(ctx context.Context, db *sql.DB, accountID int) (int, error) {
	var balance int
	err := db.QueryRowContext(ctx, "SELECT balance FROM accounts WHERE id = ?", accountID).Scan(&balance)
	if err != nil {
		fmt.Println("查询余额失败", err)
		return 0, err
	}
	fmt.Printf("账户 %d 的余额为: %d\n", accountID, balance)
	return balance, nil
}
func solve2() {
	ctx := context.Background()
	db, _ := sql.Open("sqlite", "file:bank.db?_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)")
	defer db.Close()
	db.SetMaxOpenConns(1)
	_, _ = db.ExecContext(ctx, `
		CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY, balance INTEGER NOT NULL);
		CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY AUTOINCREMENT, from_id INTEGER, to_id INTEGER, amount INTEGER);
		INSERT OR IGNORE INTO accounts(id, balance) VALUES(1, 100), (2, 20);
	`)
	for {
		op := 0
		fmt.Println("请输入操作：1.转账 2.查询余额 3.退出")
		fmt.Scanln(&op)
		switch op {
		case 1:
			fmt.Println("请输入转出方ID：")
			var fromID int
			fmt.Scanln(&fromID)
			fmt.Println("请输入转入方ID：")
			var toID int
			fmt.Scanln(&toID)
			fmt.Println("请输入转账金额：")
			var amount int
			fmt.Scanln(&amount)
			transfer(ctx, db, fromID, toID, amount)
		case 2:
			user_id := 0
			fmt.Println("请输入要查询的用户ID：")
			fmt.Scanln(&user_id)
			checkBalance(ctx, db, user_id)
		case 3:
			return
		default:
			fmt.Println("无效操作")
		}
	}
	//fmt.Println("转账60:", transfer(ctx, db, 1, 2, 60), "再转60:", transfer(ctx, db, 1, 2, 60))
}
